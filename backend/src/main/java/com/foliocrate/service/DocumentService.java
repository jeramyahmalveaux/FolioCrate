package com.foliocrate.service;

import org.springframework.stereotype.Service;
import com.foliocrate.repository.DocumentRepository;
import com.foliocrate.storage.StorageService;
import com.foliocrate.model.Document;
import java.util.List;
import java.util.UUID;
import org.springframework.web.multipart.MultipartFile;
import java.util.Set;
import org.springframework.core.io.Resource;
import com.foliocrate.exception.InvalidFileException;
import com.foliocrate.exception.FileTooLargeException;
import com.foliocrate.exception.UnsupportedFileTypeException;
import com.foliocrate.exception.DocumentNotFoundException;

import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.access.AccessDeniedException;
import com.foliocrate.model.User;
import com.foliocrate.repository.UserRepository;


@Service
public class DocumentService {

    private static final long MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 mb
    private static final Set<String> ALLOWED_CONTENT_TYPES = Set.of(
        "image/png",
        "image/jpeg",
        "application/pdf",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "application/msword"
);
    
    private final DocumentRepository documentRepository;
    private final StorageService storageService;
    private final UserRepository userRepository;

    public DocumentService(DocumentRepository documentRepository, StorageService storageService, UserRepository userRepository) {
        this.documentRepository = documentRepository;
        this.storageService = storageService;
        this.userRepository = userRepository;
    }

    public List<Document> getAllDocuments(){
        User currentUser = getCurrentUser();
        return documentRepository.findByOwner_Id(currentUser.getId());
    }

    private User getCurrentUser() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !authentication.isAuthenticated()
                || "anonymousUser".equals(authentication.getPrincipal())) {
            throw new AccessDeniedException("Authentication required");
        }

        return userRepository.findByEmail(authentication.getName())
            .orElseThrow(() ->
                new AccessDeniedException("Authenticated user not found")
            );
    }

    public Document getDocumentById(UUID id){
        User currentUser = getCurrentUser();
        return documentRepository.findByIdAndOwner_Id(id, currentUser.getId())
                .orElseThrow(() -> new DocumentNotFoundException("Document not found"));
    }

    public void deleteDocument(UUID id) {
        Document document = getDocumentById(id);

        if (document.getStorageKey() != null) {
            storageService.delete(document.getStorageKey());
        }

        documentRepository.deleteById(id);

    }

    public Document uploadDocument(MultipartFile file) {
        if (file.isEmpty()) {
            throw new InvalidFileException("File is empty");
        }
        if (file.getSize() > MAX_FILE_SIZE) {
            throw new FileTooLargeException("File size exceeds the maximum limit of 10 MB");
        }
        if (!ALLOWED_CONTENT_TYPES.contains(file.getContentType())) {
            throw new UnsupportedFileTypeException("File type is not allowed");
        }
        Document document = new Document();
        document.setOwner(getCurrentUser());
        document.setOriginalFilename(file.getOriginalFilename());
        document.setContentType(file.getContentType());
        document.setSizeBytes(file.getSize());
        document.setStorageKey(storageService.store(file));
        document.setUploadedAt(java.time.LocalDateTime.now());
        return documentRepository.save(document);
    }
    public Resource loadDocumentFile(Document document) {
        return storageService.load(document.getStorageKey());
        
    }
}
