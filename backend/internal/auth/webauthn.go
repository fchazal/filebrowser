package auth

import (
	"crypto/rand"
	"encoding/base64"
	"encoding/hex"
	"fmt"
	"net/http"
	"net/url"
	"slices"
	"strconv"
	"sync"
	"time"

	"github.com/go-webauthn/webauthn/protocol"
	"github.com/go-webauthn/webauthn/webauthn"
	"github.com/gtsteffaniak/filebrowser/backend/internal/database/users"
	"github.com/gtsteffaniak/filebrowser/backend/internal/errors"
	"github.com/gtsteffaniak/filebrowser/backend/internal/ports"
	"github.com/gtsteffaniak/filebrowser/backend/pkg/settings"
)

type webAuthnSession struct {
	SessionData *webauthn.SessionData
	UserID      uint64
	Login       bool
	ExpiresAt   time.Time
}

type WebAuthnService struct {
	config   *webauthn.Config
	users    ports.UserReader
	sessions sync.Map
	stopCh   chan struct{}
}

var webAuthnInstance *WebAuthnService

func InitWebAuthn(users ports.UserReader) error {
	cfg := &settings.Config.Auth.Methods.PasskeyAuth
	if !cfg.Enabled {
		webAuthnInstance = nil
		return nil
	}

	waCfg, err := deriveWebAuthnConfig(cfg)
	if err != nil {
		return fmt.Errorf("webauthn config derivation failed: %w", err)
	}

	if _, err = webauthn.New(waCfg); err != nil {
		return fmt.Errorf("failed to initialize WebAuthn: %w", err)
	}

	webAuthnInstance = &WebAuthnService{
		config: waCfg,
		users:  users,
		stopCh: make(chan struct{}),
	}
	go webAuthnInstance.cleanupExpiredSessions()
	return nil
}

func GetWebAuthn() *WebAuthnService {
	return webAuthnInstance
}

func IsWebAuthnEnabled() bool {
	return webAuthnInstance != nil
}

// at returns the relying party for the address a request came to: one server can be reached at several names.
// What is set in the configuration comes first.
func (s *WebAuthnService) at(rpID, origin string) (*webauthn.WebAuthn, error) {
	set := &settings.Config.Auth.Methods.PasskeyAuth
	c := *s.config
	if set.RPID == "" {
		c.RPID = rpID
	}
	if len(set.RPOrigins) == 0 && !slices.Contains(c.RPOrigins, origin) {
		c.RPOrigins = append(slices.Clone(c.RPOrigins), origin)
	}
	return webauthn.New(&c)
}

// take gives a session once: it cannot be used again.
func (s *WebAuthnService) take(sessionID string) (*webAuthnSession, error) {
	v, ok := s.sessions.LoadAndDelete(sessionID)
	if !ok {
		return nil, errors.ErrPasskeyInvalidSession
	}
	sess, ok := v.(*webAuthnSession)
	if !ok || time.Now().After(sess.ExpiresAt) {
		return nil, errors.ErrPasskeyInvalidSession
	}
	return sess, nil
}

func generateSessionID() string {
	b := make([]byte, 16)
	if _, err := rand.Read(b); err != nil {
		return hex.EncodeToString([]byte(fmt.Sprintf("%d", time.Now().UnixNano())))
	}
	return hex.EncodeToString(b)
}

func (s *WebAuthnService) userByID(id uint64) (*users.User, error) {
	if s.users == nil {
		return nil, errors.ErrNotExist
	}
	u, err := s.users.GetUserByID(id)
	if err != nil {
		return nil, err
	}
	return &u, nil
}

// BeginLogin asks for any passkey of this site. The passkey itself says whose it is, so no user name is needed.
func (s *WebAuthnService) BeginLogin(rpID, origin string) (string, *protocol.CredentialAssertion, error) {
	wa, err := s.at(rpID, origin)
	if err != nil {
		return "", nil, fmt.Errorf("failed to begin WebAuthn login: %w", err)
	}
	assertion, sessionData, err := wa.BeginDiscoverableLogin(webauthn.WithUserVerification(protocol.VerificationRequired))
	if err != nil {
		return "", nil, fmt.Errorf("failed to begin WebAuthn login: %w", err)
	}
	sessionID := generateSessionID()
	s.sessions.Store(sessionID, &webAuthnSession{SessionData: sessionData, Login: true, ExpiresAt: time.Now().Add(5 * time.Minute)})
	return sessionID, assertion, nil
}

// FinishLogin checks the answer of the passkey and returns its owner.
func (s *WebAuthnService) FinishLogin(sessionID, rpID, origin string, r *http.Request) (*users.User, error) {
	sess, err := s.take(sessionID)
	if err != nil {
		return nil, err
	}
	if !sess.Login {
		return nil, errors.ErrPasskeyInvalidSession
	}
	wa, err := s.at(rpID, origin)
	if err != nil {
		return nil, err
	}
	var user *users.User
	_, credential, err := wa.FinishPasskeyLogin(func(_, handle []byte) (webauthn.User, error) {
		id, idErr := strconv.ParseUint(string(handle), 10, 64)
		if idErr != nil {
			return nil, errors.ErrNotExist
		}
		u, getErr := s.userByID(id)
		if getErr != nil {
			return nil, getErr
		}
		user = u
		return u, nil
	}, *sess.SessionData, r)
	if err != nil {
		return nil, fmt.Errorf("%w: %v", errors.ErrPasskeyVerification, err)
	}
	if user.LoginMethod != users.LoginMethodPassword {
		return nil, errors.ErrWrongLoginMethod
	}
	id := base64.RawURLEncoding.EncodeToString(credential.ID)
	for i := range user.PasskeyCredentials {
		if user.PasskeyCredentials[i].ID == id {
			users.UpdateCredentialFromLibrary(&user.PasskeyCredentials[i], credential)
		}
	}
	return user, nil
}

func (s *WebAuthnService) BeginRegistration(user *users.User, rpID, origin string) (sessionID string, creation *protocol.CredentialCreation, err error) {
	wa, err := s.at(rpID, origin)
	if err != nil {
		return "", nil, fmt.Errorf("failed to begin WebAuthn registration: %w", err)
	}
	creation, sessionData, err := wa.BeginRegistration(user, webauthn.WithExclusions(webauthn.Credentials(user.WebAuthnCredentials()).CredentialDescriptors()))
	if err != nil {
		return "", nil, fmt.Errorf("failed to begin WebAuthn registration: %w", err)
	}

	sessionID = generateSessionID()
	s.sessions.Store(sessionID, &webAuthnSession{
		SessionData: sessionData,
		UserID:      user.ID,
		ExpiresAt:   time.Now().Add(5 * time.Minute),
	})

	return sessionID, creation, nil
}

func (s *WebAuthnService) FinishRegistration(user *users.User, sessionID, credentialName, rpID, origin string, r *http.Request) error {
	sess, err := s.take(sessionID)
	if err != nil {
		return err
	}
	if sess.Login || sess.UserID != user.ID {
		return errors.ErrUnauthorized
	}

	wa, err := s.at(rpID, origin)
	if err != nil {
		return err
	}
	credential, err := wa.FinishRegistration(user, *sess.SessionData, r)
	if err != nil {
		return fmt.Errorf("failed to finish WebAuthn registration: %w", err)
	}

	credB64 := base64.RawURLEncoding.EncodeToString(credential.ID)
	for _, c := range user.PasskeyCredentials {
		if c.ID == credB64 {
			return errors.ErrPasskeyExists
		}
	}

	newCred := users.CredentialFromLibrary(credentialName, credential)
	user.PasskeyCredentials = append(user.PasskeyCredentials, newCred)
	return nil
}

func (s *WebAuthnService) DeleteCredential(user *users.User, credentialID string) error {
	for i, c := range user.PasskeyCredentials {
		if c.ID == credentialID {
			user.PasskeyCredentials = append(user.PasskeyCredentials[:i], user.PasskeyCredentials[i+1:]...)
			return nil
		}
	}
	return errors.ErrPasskeyNoCredential
}

func (s *WebAuthnService) cleanupExpiredSessions() {
	ticker := time.NewTicker(2 * time.Minute)
	defer ticker.Stop()
	for {
		select {
		case <-ticker.C:
			now := time.Now()
			s.sessions.Range(func(key, value interface{}) bool {
				sess, ok := value.(*webAuthnSession)
				if !ok {
					s.sessions.Delete(key)
					return true
				}
				if now.After(sess.ExpiresAt) {
					s.sessions.Delete(key)
				}
				return true
			})
		case <-s.stopCh:
			return
		}
	}
}

func deriveWebAuthnConfig(cfg *settings.PasskeyAuthConfig) (*webauthn.Config, error) {
	rpID := cfg.RPID
	if rpID == "" {
		if settings.Config.Http.ExternalUrl != "" {
			if u, err := url.Parse(settings.Config.Http.ExternalUrl); err == nil {
				rpID = u.Hostname()
			}
		}
		if rpID == "" {
			rpID = "localhost"
		}
	}

	displayName := cfg.RPDisplayName
	if displayName == "" {
		displayName = settings.Config.Frontend.Name
	}
	if displayName == "" {
		displayName = "Files"
	}

	origins := cfg.RPOrigins
	if len(origins) == 0 {
		if settings.Config.Http.ExternalUrl != "" {
			origins = append(origins, settings.Config.Http.ExternalUrl)
		}
		if settings.Config.Http.InternalUrl != "" && settings.Config.Http.InternalUrl != settings.Config.Http.ExternalUrl {
			origins = append(origins, settings.Config.Http.InternalUrl)
		}
		if len(origins) == 0 {
			origins = append(origins, "http://localhost")
		}
	}

	return &webauthn.Config{
		RPID:                  rpID,
		RPDisplayName:         displayName,
		RPOrigins:             origins,
		AttestationPreference: protocol.PreferNoAttestation,
		AuthenticatorSelection: protocol.AuthenticatorSelection{
			// A passkey replaces the user name and the password: it must know its owner, and check who holds it.
			ResidentKey:        protocol.ResidentKeyRequirementRequired,
			RequireResidentKey: protocol.ResidentKeyRequired(),
			UserVerification:   protocol.VerificationRequired,
		},
	}, nil
}
