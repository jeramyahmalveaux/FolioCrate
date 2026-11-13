package com.foliocrate.repository;
import org.springframework.data.jpa.repository.JpaRepository;
import com.foliocrate.model.Document;
import java.util.UUID;
import java.util.List;
import java.util.Optional;

public interface DocumentRepository extends JpaRepository<Document, UUID> {
    
    List<Document> findByOwner_Id(UUID ownerId);

    Optional<Document> findByIdAndOwner_Id(UUID documentId, UUID ownerId);
}
