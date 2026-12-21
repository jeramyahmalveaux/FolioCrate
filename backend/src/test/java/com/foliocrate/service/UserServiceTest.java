package com.foliocrate.service;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.when;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.ArgumentMatchers.any;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;
import com.foliocrate.model.User;
import com.foliocrate.dto.RegistrationRequest;
import com.foliocrate.dto.LoginRequest;
import com.foliocrate.exception.DuplicateEmailException;
import com.foliocrate.exception.InvalidCredentialsException;
import static org.mockito.Mockito.mock;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertNotNull;


import com.foliocrate.repository.UserRepository;

@ExtendWith(MockitoExtension.class)
class UserServiceTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private PasswordEncoder passwordEncoder;

    @InjectMocks
    private UserService userService;

    @Test
    void registerUser_shouldRejectDuplicateEmail() {
        // Arrange
        String email = "test@example.com";
        String password = "TestPassword123!";
        RegistrationRequest request = new RegistrationRequest();
        request.setEmail(email);
        request.setPassword(password);
        User existingUser = mock(User.class);

        when(userRepository.findByEmail(email)).thenReturn(Optional.of(existingUser));

        // Act & Assert
        assertThrows(DuplicateEmailException.class, () -> userService.registerUser(request));

        verify(userRepository).findByEmail(email);
        verify(userRepository, never()).save(any(User.class));
        verifyNoInteractions(passwordEncoder);
    }

    @Test
    void registerUser_shouldSuccessfullyRegisterUser() {
        // Arrange
        String email = "test@example.com";
        String password = "TestPassword123!";
        String encodedPassword = "mocked-hashed-password";
        RegistrationRequest request = new RegistrationRequest();
        request.setEmail(email);
        request.setPassword(password);

        when(userRepository.findByEmail(email)).thenReturn(Optional.empty());
        when(passwordEncoder.encode(password)).thenReturn(encodedPassword);
        when(userRepository.save(any(User.class))).thenAnswer(invocation -> invocation.getArgument(0));

        // Act
        User registeredUser = userService.registerUser(request);
        // Assert
        assertNotNull(registeredUser);
        assertEquals(email, registeredUser.getEmail());
        assertEquals(encodedPassword, registeredUser.getPasswordHash());

        verify(userRepository).findByEmail(email);
        verify(passwordEncoder).encode(password);
        verify(userRepository).save(registeredUser);
    }

    @Test
    void loginUser_shouldSuccessfullyLoginUser() {
        // Arrange
        String email = "test@example.com";
        String password = "TestPassword123!";
        String encodedPassword = "mocked-hashed-password";

        LoginRequest request = new LoginRequest();
        request.setEmail(email);
        request.setPassword(password);
        
        User user = mock(User.class);
        when(user.getPasswordHash()).thenReturn(encodedPassword);
        when(userRepository.findByEmail(email)).thenReturn(Optional.of(user));
        when(passwordEncoder.matches(password, encodedPassword)).thenReturn(true);

        // Act
        User loggedInUser = userService.loginUser(request);

        // Assert
        assertNotNull(loggedInUser);
        assertSame(user, loggedInUser);

        verify(userRepository).findByEmail(email);
        verify(passwordEncoder).matches(password, encodedPassword);
        verify(userRepository, never()).save(any(User.class));
    }

    @Test
    void loginUser_shouldRejectInvalidCredentials() {
        // Arrange
        String email = "test@example.com";
        String password = "TestPassword123!";
        String encodedPassword = "mocked-hashed-password";

        LoginRequest request = new LoginRequest();
        request.setEmail(email);
        request.setPassword(password);

        User user = mock(User.class);
        when(user.getPasswordHash()).thenReturn(encodedPassword);
        when(userRepository.findByEmail(email)).thenReturn(Optional.of(user));
        when(passwordEncoder.matches(password, encodedPassword)).thenReturn(false);

        // Act & Assert
        assertThrows(InvalidCredentialsException.class, () -> userService.loginUser(request));

        verify(userRepository).findByEmail(email);
        verify(passwordEncoder).matches(password, encodedPassword);
        verify(userRepository, never()).save(any(User.class));
    }

    @Test
    void loginUser_shouldRejectUnknownEmail() {
        // Arrange
        String email = "unknown@example.com";
        String password = "TestPassword123!";

        LoginRequest request = new LoginRequest();
        request.setEmail(email);
        request.setPassword(password);

        when(userRepository.findByEmail(email)).thenReturn(Optional.empty());

        // Act & Assert
        assertThrows(InvalidCredentialsException.class, () -> userService.loginUser(request));

        verify(userRepository).findByEmail(email);
        verify(userRepository, never()).save(any(User.class));
        verifyNoInteractions(passwordEncoder);
    }
}