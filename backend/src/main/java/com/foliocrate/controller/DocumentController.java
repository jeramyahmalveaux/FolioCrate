package com.foliocrate.controller;

import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.http.HttpHeaders;
import org.springframework.core.io.Resource;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import com.foliocrate.service.DocumentService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PathVariable;
import java.util.UUID;
import org.springframework.http.ResponseEntity;
import org.springframework.web.multipart.MultipartFile;

import com.foliocrate.model.Document;
import com.foliocrate.dto.DocumentResponse;
import java.util.List;

@RestController
@RequestMapping("/api/documents")
public class DocumentController {
    private final DocumentService documentService;

    private DocumentResponse toResponse(Document document) {
    return new DocumentResponse(
        document.getId(),
        document.getOriginalFilename(),
        document.getContentType(),
        document.getSizeBytes(),
        document.getUploadedAt()
    );
}

    public DocumentController(DocumentService documentService){
        this.documentService = documentService;
    }

    @GetMapping
    public List<DocumentResponse> getAllDocuments(){
        return documentService.getAllDocuments().stream().map(this::toResponse).toList();
    }

    @GetMapping("/{id}")
    public DocumentResponse getDocumentById(@PathVariable UUID id){
        Document document = documentService.getDocumentById(id);
        return toResponse(document);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteDocument(@PathVariable UUID id){
        documentService.deleteDocument(id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/upload")
    public DocumentResponse uploadDocument(@RequestParam("file") MultipartFile file) {
        Document document = documentService.uploadDocument(file);
        return toResponse(document);
    }

    @GetMapping("/{id}/download")
    public ResponseEntity<Resource> downloadDocument(@PathVariable UUID id) {
        Document document = documentService.getDocumentById(id);
        Resource resource = documentService.loadDocumentFile(document);
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + document.getOriginalFilename() + "\"")
                .contentType(MediaType.parseMediaType(document.getContentType()))
                .body(resource);
    }
}
