# Stage 1: Build the frontend
FROM node:24-bookworm-slim AS frontend-build

WORKDIR /app

COPY frontend/package.json frontend/package-lock.json ./

RUN npm ci

COPY frontend/ ./

RUN npm run build


# Stage 2: Build the backend
FROM eclipse-temurin:25-jdk-noble AS backend-build

WORKDIR /app

COPY backend/.mvn/ .mvn/
COPY backend/mvnw backend/pom.xml ./
COPY backend/src/ ./src/

COPY --from=frontend-build /app/dist/ ./src/main/resources/static/

RUN sed -i 's/\r$//' mvnw && \
    bash ./mvnw --batch-mode -DskipTests clean package


# Stage 3: Run the application
FROM eclipse-temurin:25-jre-noble

WORKDIR /app

RUN groupadd --system foliocrate && \
    useradd --system --gid foliocrate --home-dir /app foliocrate && \
    mkdir -p /app/uploads && \
    chown foliocrate:foliocrate /app/uploads

COPY --from=backend-build /app/target/backend-0.0.1-SNAPSHOT.jar app.jar

USER foliocrate

EXPOSE 8080

ENTRYPOINT ["java", "-jar", "app.jar"]