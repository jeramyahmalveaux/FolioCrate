package com.foliocrate.service;

import org.springframework.stereotype.Service;
import com.foliocrate.repository.DocumentRepository;
import com.foliocrate.storage.StorageService;
import com.foliocrate.model.Document;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.core.io.Resource;


@Service
public class DocumentService {

    private static final long MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 mb
    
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

    public Optional<Document> getDocumentById(UUID id){
        return documentRepository.findById(id);
    }

    public boolean deleteDocument(UUID id) {
        Optional<Document> documentOptional = documentRepository.findById(id);

        if (documentOptional.isEmpty()) {
            return false;
        }

        Document document = documentOptional.get();

        if (document.getStorageKey() != null) {
            storageService.delete(document.getStorageKey());
        }

        documentRepository.deleteById(id);

        return true;
    }

    public Document uploadDocument(MultipartFile file) {
        if (file.isEmpty()) {
            throw new IllegalArgumentException("File is empty");
        }
        if (file.getSize() > MAX_FILE_SIZE) {
            throw new IllegalArgumentException("File size exceeds the maximum limit of 10 MB");
        }
        Document document = new Document();
        document.setOriginalFilename(file.getOriginalFilename());
        document.setContentType(file.getContentType());
        document.setSizeBytes(file.getSize());
        document.setStorageKey(storageService.store(file));
        document.setUploadedAt(java.time.LocalDateTime.now());
        return documentRepository.save(document);
    }
    public Resource loadDocumentFile(UUID id) {
        Document document = documentRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Document not found"));

        return storageService.load(document.getStorageKey());
        
    }
}
