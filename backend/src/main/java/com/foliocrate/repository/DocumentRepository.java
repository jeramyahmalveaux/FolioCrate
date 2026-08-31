package com.foliocrate.repository;
import org.springframework.data.jpa.repository.JpaRepository;
import com.foliocrate.model.Document;
import java.util.UUID;

public interface DocumentRepository extends JpaRepository<Document, UUID> {
    
}
