package com.foliocrate.service;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.api.AfterEach;
import org.mockito.Mock;
import org.mockito.InjectMocks;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.mock.web.MockMultipartFile;

import com.foliocrate.model.User;
import com.foliocrate.model.Document;
import com.foliocrate.repository.DocumentRepository;
import com.foliocrate.repository.UserRepository;
import com.foliocrate.storage.StorageService;
import com.foliocrate.exception.InvalidFileException;
import com.foliocrate.exception.UnsupportedFileTypeException;
import com.foliocrate.exception.DocumentNotFoundException;
import com.foliocrate.exception.FileTooLargeException;

import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.verifyNoInteractions;

import org.junit.jupiter.api.AfterEach;

import com.foliocrate.model.User;
import com.foliocrate.model.Document;

import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.mockito.Mockito.when;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertNotNull;

@ExtendWith(MockitoExtension.class)
class DocumentServiceTest {

    @Mock
    private DocumentRepository documentRepository;

    @Mock
    private StorageService storageService;

    @Mock
    private UserRepository userRepository;

    @InjectMocks
    private DocumentService documentService;

    @Test
    void uploadDocument_shouldRejectEmptyFile() {

        // Arrange
        MockMultipartFile file = new MockMultipartFile(
            "file",
            "empty.pdf",
            "application/pdf",
            new byte[0]
        );

        // Act and Assert
        assertThrows(
            InvalidFileException.class,
            () -> documentService.uploadDocument(file)
        );

        verifyNoInteractions(
            documentRepository,
            storageService,
            userRepository
        );
    }

    @Test
    void uploadDocument_shouldRejectUnsupportedFileType(){

        //Arrange
        MockMultipartFile file = new MockMultipartFile(
            "file",
            "unsupported.txt",
            "text/plain",
            new byte[]{1,2,3}
        );
        //Act and Assert
        assertThrows(
            UnsupportedFileTypeException.class,
            () -> documentService.uploadDocument(file)
        );

        verifyNoInteractions(
            documentRepository,
            storageService,
            userRepository
        );
    }

    @Test
    void uploadDocument_shouldRejectFileExceedingMaxSize(){

        //Arrange
        byte[] largeContent = new byte[(10 * 1024 * 1024) + 1];
        MockMultipartFile file = new MockMultipartFile(
            "file",
            "large.pdf",
            "application/pdf",
            largeContent
        );

        //Act and Assert
        assertThrows(
            FileTooLargeException.class,
            () -> documentService.uploadDocument(file)
        );

        verifyNoInteractions(
            documentRepository,
            storageService,
            userRepository
        );
    }

    @Test
    void uploadDocument_shouldSuccesfullyUploadFile(){
        //Arrange
        String email = "user@example.com";
        User user = mock(User.class);

        UsernamePasswordAuthenticationToken auth = 
            new UsernamePasswordAuthenticationToken(email, null, List.of());
        
        SecurityContextHolder.getContext().setAuthentication(auth);

        when(userRepository.findByEmail(email)).thenReturn(Optional.of(user));

        MockMultipartFile file = new MockMultipartFile(
            "file",
            "document.pdf",
            "application/pdf",
            new byte[]{1,2,3}
        );

        String storageKey = "test-document.pdf";
        when(storageService.store(file)).thenReturn(storageKey);

        when(documentRepository.save(any(Document.class))).thenAnswer(invocation -> invocation.getArgument(0));

        //Act
        Document uploadedDocument = documentService.uploadDocument(file);

        //Assert
        assertNotNull(uploadedDocument.getUploadedAt());
        assertEquals("document.pdf", uploadedDocument.getOriginalFilename());
        assertEquals("application/pdf", uploadedDocument.getContentType());
        assertEquals(file.getSize(), uploadedDocument.getSizeBytes());
        assertEquals(storageKey, uploadedDocument.getStorageKey());
        assertSame(user, uploadedDocument.getOwner());

        verify(storageService).store(file);
        verify(documentRepository).save(uploadedDocument);
        verify(userRepository).findByEmail(email);
    }

    @Test
    void getDocumentById_shouldReturnOwnedDocument() {
        // Arrange
        String email = "test@example.com";
        UUID userId = UUID.randomUUID();
        UUID documentId = UUID.randomUUID();

        User user = mock(User.class);
        Document document = mock(Document.class);

        when(user.getId()).thenReturn(userId);

        UsernamePasswordAuthenticationToken auth = 
            new UsernamePasswordAuthenticationToken(email, null, List.of());
        SecurityContextHolder.getContext().setAuthentication(auth);

        when(userRepository.findByEmail(email)).thenReturn(Optional.of(user));
        when(documentRepository.findByIdAndOwner_Id(documentId, userId)).thenReturn(Optional.of(document));

        // Act
        Document result = documentService.getDocumentById(documentId);

        // Assert
        assertSame(document, result);
        verify(userRepository).findByEmail(email);
        verify(documentRepository).findByIdAndOwner_Id(documentId, userId);
    }

    @Test
    void getDocumentById_shouldThrowWhenDocumentNotOwnedByUser(){
        //Arrange
        String email = "test@example.com";
        UUID userId = UUID.randomUUID();
        UUID documentId = UUID.randomUUID();
        User user = mock(User.class);

        when(user.getId()).thenReturn(userId);

        UsernamePasswordAuthenticationToken auth = 
            new UsernamePasswordAuthenticationToken(email, null, List.of());
        SecurityContextHolder.getContext().setAuthentication(auth);

        when(userRepository.findByEmail(email)).thenReturn(Optional.of(user));
        when(documentRepository.findByIdAndOwner_Id(documentId, userId)).thenReturn(Optional.empty());

        //Act and Assert
        assertThrows(DocumentNotFoundException.class,
            () -> documentService.getDocumentById(documentId)
        );

        verify(userRepository).findByEmail(email);
        verify(documentRepository).findByIdAndOwner_Id(documentId, userId);

    }

    @Test
    void deleteDocument_shouldRejectUnauthorizedDeletion(){
        String email = "test@example.com";
        UUID userId = UUID.randomUUID();
        UUID documentId = UUID.randomUUID();
        User user = mock(User.class);

        when(user.getId()).thenReturn(userId);

        UsernamePasswordAuthenticationToken auth = 
            new UsernamePasswordAuthenticationToken(email, null, List.of());
        SecurityContextHolder.getContext().setAuthentication(auth);
        
        when(userRepository.findByEmail(email)).thenReturn(Optional.of(user));
        when(documentRepository.findByIdAndOwner_Id(documentId, userId)).thenReturn(Optional.empty());

        //Act and Assert
        assertThrows(DocumentNotFoundException.class,   
            () -> documentService.deleteDocument(documentId)
        );

        verify(userRepository).findByEmail(email);
        verify(documentRepository).findByIdAndOwner_Id(documentId, userId);
        verifyNoInteractions(storageService);
        verify(documentRepository, never()).deleteById(any(UUID.class));
    }

    @Test
    void deleteDocument_shouldDeleteOwnedDocument() {
        // Arrange
        String email = "test@example.com";
        String storageKey = "test-document.pdf";
        UUID userId = UUID.randomUUID();
        UUID documentId = UUID.randomUUID();

        User user = mock(User.class);
        Document document = mock(Document.class);

        when(user.getId()).thenReturn(userId);

        UsernamePasswordAuthenticationToken auth = 
            new UsernamePasswordAuthenticationToken(email, null, List.of());
        SecurityContextHolder.getContext().setAuthentication(auth);

        when(userRepository.findByEmail(email)).thenReturn(Optional.of(user));
        when(documentRepository.findByIdAndOwner_Id(documentId, userId)).thenReturn(Optional.of(document));
        when(document.getStorageKey()).thenReturn(storageKey);

        // Act
        documentService.deleteDocument(documentId);

        // Assert
        verify(userRepository).findByEmail(email);
        verify(documentRepository).findByIdAndOwner_Id(documentId, userId);
        verify(documentRepository).deleteById(documentId);
        verify(storageService).delete(storageKey);
    }

    @AfterEach
    void tearDown() {
        SecurityContextHolder.clearContext();
    }
}

