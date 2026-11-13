package com.foliocrate.controller;

import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.foliocrate.dto.RegistrationRequest;
import com.foliocrate.dto.LoginRequest;
import com.foliocrate.service.UserService;
import com.foliocrate.model.User;
import com.foliocrate.dto.RegistrationResponse;

import org.springframework.http.ResponseEntity;
import org.springframework.http.HttpStatus;

import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.security.web.authentication.session.SessionAuthenticationStrategy;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.security.core.Authentication;

import jakarta.validation.Valid;
import java.util.Collections;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

@RestController 
@RequestMapping("/api/auth")
public class AuthController {

    private final UserService userService;
    private final SecurityContextRepository securityContextRepository; 
    private final SessionAuthenticationStrategy sessionAuthenticationStrategy; 

    public AuthController(UserService userService, SecurityContextRepository securityContextRepository, SessionAuthenticationStrategy sessionAuthenticationStrategy) {
        this.userService = userService;
        this.securityContextRepository = securityContextRepository;
        this.sessionAuthenticationStrategy = sessionAuthenticationStrategy;
    }

    @PostMapping("/register")
    public ResponseEntity<RegistrationResponse> registerUser(@Valid @RequestBody RegistrationRequest request) {
        User registeredUser = userService.registerUser(request);
        RegistrationResponse response = new RegistrationResponse(registeredUser.getEmail(), registeredUser.getId());
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }
    @PostMapping("/login")
    public ResponseEntity<RegistrationResponse> loginUser(
        @Valid @RequestBody LoginRequest request,
        HttpServletRequest httpRequest, 
        HttpServletResponse httpResponse) {
            User user = userService.loginUser(request);
            RegistrationResponse response = new RegistrationResponse(user.getEmail(), user.getId());
            UsernamePasswordAuthenticationToken authenticationToken = new UsernamePasswordAuthenticationToken(user.getEmail(), null, Collections.emptyList());
            sessionAuthenticationStrategy.onAuthentication(authenticationToken, httpRequest, httpResponse);
            SecurityContext securityContext = SecurityContextHolder.createEmptyContext();
            securityContext.setAuthentication(authenticationToken);
            SecurityContextHolder.setContext(securityContext);
            securityContextRepository.saveContext(securityContext, httpRequest, httpResponse);
            return ResponseEntity.status(HttpStatus.OK).body(response);
    }

    @GetMapping("/csrf")
    public CsrfToken getCsrfToken(CsrfToken csrfToken) {
        return csrfToken;
    }

    @GetMapping("/me")
    public ResponseEntity<RegistrationResponse> getCurrentUser(Authentication authentication) {
        User user = userService.getUserByEmail(authentication.getName());
        RegistrationResponse response = new RegistrationResponse(user.getEmail(), user.getId());
        return ResponseEntity.ok(response);
    }

}
