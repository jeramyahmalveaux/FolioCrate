package com.foliocrate.dto;

import java.util.UUID;

public class RegistrationResponse {    

    private String email;
    private UUID userId;

    public RegistrationResponse(String email, UUID userId) {
        this.email = email;
        this.userId = userId;
    }

    // Getters and setters
    public String getEmail() {
        return email;
    }

    public UUID getUserId() {
        return userId;
    }

}