# One-service image for free cloud hosting (Render): the React app is built and packed into the
# Spring Boot jar, so the site and the API share one address (no CORS, no second service).
# Local development does not use this file: run ./start.sh instead.

# 1) Frontend
FROM node:22-alpine AS web
WORKDIR /web
COPY student-marketplace-main/package.json student-marketplace-main/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY student-marketplace-main/ ./
# .env.production: VITE_API_BASE_URL=/api/client, real backend (no mock)
RUN npm run build

# 2) Backend with the frontend inside
FROM maven:3.9-eclipse-temurin-21 AS api
WORKDIR /app
COPY student-marketplace/pom.xml .
RUN mvn -B -q dependency:go-offline
COPY student-marketplace/src ./src
COPY --from=web /web/dist ./src/main/resources/static
RUN mvn -B -q package -DskipTests

# 3) Runtime
FROM eclipse-temurin:21-jre
WORKDIR /app
RUN useradd --system --create-home marketplace
USER marketplace
COPY --from=api /app/target/student-marketplace-1.0.0.jar app.jar
# Free hosts have no persistent disk: keep photos in PostgreSQL.
ENV PHOTO_STORAGE=db
# Fits the 512 MB free instance; JAVA_OPTS can override it.
ENV JAVA_OPTS="-Xmx300m -XX:MaxMetaspaceSize=150m -Xss512k -XX:+UseSerialGC -XX:TieredStopAtLevel=1"
EXPOSE 8080
ENTRYPOINT ["sh", "-c", "exec java $JAVA_OPTS -jar app.jar"]
