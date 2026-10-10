package com.foliocrate.service;

import org.springframework.stereotype.Service;
import com.foliocrate.repository.DocumentRepository;
import com.foliocrate.storage.StorageService;
import com.foliocrate.model.Document;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.web.multipart.MultipartFile;
import java.util.Set;
import org.springframework.core.io.Resource;
import com.foliocrate.exception.InvalidFileException;
import com.foliocrate.exception.FileTooLargeException;
import com.foliocrate.exception.UnsupportedFileTypeException;
import com.foliocrate.exception.DocumentNotFoundException;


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

    public DocumentService(DocumentRepository documentRepository, StorageService storageService) {
        this.documentRepository = documentRepository;
        this.storageService = storageService;
    }

    public List<Document> getAllDocuments(){
        return documentRepository.findAll();
    }

    public Document saveDocument(Document document){
        document.setUploadedAt(java.time.LocalDateTime.now());
        return documentRepository.save(document);
    }

    public Document getDocumentById(UUID id){
        return documentRepository.findById(id)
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
