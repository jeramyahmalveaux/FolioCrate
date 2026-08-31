package com.foliocrate.service;

import org.springframework.stereotype.Service;
import com.foliocrate.repository.DocumentRepository;
import com.foliocrate.model.Document;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Service
public class DocumentService {
    
    private final DocumentRepository documentRepository;

    public DocumentService(DocumentRepository documentRepository) {
        this.documentRepository = documentRepository;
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

    public boolean deleteDocument(UUID id){
        if(!documentRepository.existsById(id)) {
            return false;
        }
        documentRepository.deleteById(id);
        return true;
    }
}
