package handlers

import (
	"encoding/json"
	"errors"
	"log"
	"net/http"
	"strings"

	"faceit-stats/internal/storage"

	"golang.org/x/crypto/bcrypt"
)

type registerRequest struct {
	Email          string `json:"email"`
	Password       string `json:"password"`
	FaceitNickname string `json:"faceit_nickname"`
}

// POST /api/register
func (h *Handler) Register(w http.ResponseWriter, r *http.Request) {
	r.Body = http.MaxBytesReader(w, r.Body, 1<<20)

	var req registerRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid JSON"})
		return
	}

	req.Email = strings.ToLower(strings.TrimSpace(req.Email))
	if !strings.Contains(req.Email, "@") {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid email"})
		return
	}
	if len(req.Password) < 8 || len(req.Password) > 72 {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "password must be 8-72 characters"})
		return
	}

	hash, err := bcrypt.GenerateFromPassword([]byte(req.Password), bcrypt.DefaultCost)
	if err != nil {
		log.Println("register: hash:", err)
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "server error"})
		return
	}

	id, err := h.store.CreateUser(r.Context(), req.Email, string(hash), req.FaceitNickname)
	if errors.Is(err, storage.ErrEmailTaken) {
		writeJSON(w, http.StatusConflict, map[string]string{"error": "email already registered"})
		return
	}
	if err != nil {
		log.Println("register: create:", err)
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "server error"})
		return
	}

	writeJSON(w, http.StatusCreated, map[string]any{"id": id, "email": req.Email})
}
