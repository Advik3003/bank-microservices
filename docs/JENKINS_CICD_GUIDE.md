# AVS Bank -- Jenkins CI/CD Guide

This guide explains how to run Jenkins CI/CD for the AVS Bank microservices project.

It covers two approaches:

1. Jenkins without Docker for simple local builds.
2. Jenkins with Docker, which is implemented in the root `Jenkinsfile`.

Use the Docker-based pipeline for this project because the application has multiple Spring Boot services, an Angular frontend, PostgreSQL, Kafka, Zookeeper, and Docker Compose runtime dependencies.

---

## 1. What Jenkins Should Do

A good Jenkins pipeline should check the code before it is merged or deployed.

For this project, Jenkins should:

1. Pull the latest code from Git.
2. Run backend Maven tests.
3. Run frontend Angular build and headless tests.
4. Package backend JAR files.
5. Validate Docker Compose files.
6. Build Docker images.
7. Start the application stack with Docker Compose.
8. Run API smoke tests through the API Gateway.
9. Stop and clean the test stack after the pipeline finishes.

The implemented pipeline file is:

```text
Jenkinsfile
```

---

## 2. Required Tools

### Jenkins Server

Install Jenkins using one of these options:

1. Jenkins installed directly on Windows, Linux, or macOS.
2. Jenkins running in Docker.
3. Jenkins running on a VM or cloud server.

### Jenkins Plugins

Install these Jenkins plugins:

1. Pipeline
2. Git
3. Docker Pipeline
4. JUnit
5. Credentials Binding

### Build Tools

For the Docker-based pipeline, the Jenkins agent needs:

1. Docker Engine or Docker Desktop.
2. Docker Compose v2.
3. Internet access to pull Docker images.
4. Access to the project Git repository.
5. `curl` for API smoke tests.

The Docker-based pipeline does not require Maven or Node installed directly on the Jenkins machine. Maven and Node run inside Docker containers.

---

## 3. Jenkins Without Docker

This option is simpler, but it requires tools to be installed directly on the Jenkins agent.

### Required Local Tools

Install these on the Jenkins machine:

1. Java JDK 17+
2. Maven 3.9+
3. Node.js 22+
4. npm
5. Chrome or Chromium for Angular headless tests

### Example Pipeline Without Docker

This is useful for learning, but it is not the implemented pipeline for this project.

```groovy
pipeline {
    agent any

    stages {
        stage('Checkout') {
            steps {
                checkout scm
            }
        }

        stage('Backend Tests') {
            steps {
                sh 'mvn -B test'
            }
        }

        stage('Frontend Build and Tests') {
            steps {
                dir('bank-frontend') {
                    sh 'npm ci'
                    sh 'npm run build'
                    sh 'npm run test:ci'
                }
            }
        }

        stage('Package Backend') {
            steps {
                sh 'mvn -B -DskipTests package'
            }
        }
    }
}
```

### Problems With This Approach

This approach often fails because Jenkins machines may have different Java, Maven, Node, npm, or Chrome versions.

Use Docker when you want a repeatable build environment.

---

## 4. Jenkins With Docker

The Docker-based pipeline is implemented in the root `Jenkinsfile`.

It uses:

1. `maven:3.9.9-eclipse-temurin-17` for backend tests and packaging.
2. `node:22-bookworm` for frontend build and tests.
3. Chromium inside the Node container for Angular `ChromeHeadless` tests.
4. Docker Compose to build and run the microservices stack.

### Pipeline Stages

The implemented pipeline contains these stages:

1. `Checkout`
2. `Verify Docker`
3. `Backend Tests`
4. `Frontend Build and Tests`
5. `Package Backend JARs`
6. `Validate Compose`
7. `Build Docker Images`
8. `Start Stack`
9. `Smoke Test APIs`

The pipeline also has a cleanup step that runs:

```bash
docker compose down -v
```

This removes the test containers and volumes after each run.

---

## 5. Important Project Details

### API Gateway Port

The Docker Compose file supports a configurable host port for the API Gateway:

```bash
API_GATEWAY_HOST_PORT=18080
```

The pipeline uses:

```text
18080
```

This avoids conflicts when port `8080` is already used on the Jenkins machine.

### Docker Container Names

The current `docker-compose.yml` uses fixed container names such as:

```text
account-db
api-gateway
kafka
zookeeper
```

Because of this, the Jenkins pipeline disables concurrent builds:

```groovy
disableConcurrentBuilds()
```

Do not run two builds of this project on the same Jenkins agent at the same time.

---

## 6. Create a Jenkins Job

### Step 1: Push Code to Git

Jenkins should read the project from GitHub, GitLab, Bitbucket, or another Git server.

Check the remote:

```bash
git remote -v
```

If no remote exists, add one:

```bash
git remote add origin <repo-url>
git push -u origin master
```

Or, if your repository uses `main`:

```bash
git push -u origin main
```

### Step 2: Create Pipeline Job

In Jenkins:

1. Click `New Item`.
2. Enter a job name, for example `avs-bank-ci-cd`.
3. Select `Pipeline`.
4. Click `OK`.

### Step 3: Configure Git

In the job configuration:

1. Go to `Pipeline`.
2. Set `Definition` to `Pipeline script from SCM`.
3. Set `SCM` to `Git`.
4. Enter your repository URL.
5. Select credentials if the repository is private.
6. Set branch to `*/master` or `*/main`.
7. Set script path to:

```text
Jenkinsfile
```

8. Save the job.

### Step 4: Run the Job

Click:

```text
Build Now
```

Open `Console Output` to watch each stage.

---

## 7. Run Jenkins in Docker

If you want Jenkins itself to run in Docker, the Jenkins container must be able to run Docker commands.

### Option A: Jenkins Installed on Host

This is the easiest setup on Windows with Docker Desktop:

1. Install Jenkins on Windows.
2. Install Docker Desktop.
3. Make sure `docker` and `docker compose` work from the Jenkins service account.
4. Run the Jenkins pipeline.

Check from the Jenkins machine:

```bash
docker --version
docker compose version
```

### Option B: Jenkins Container With Docker Socket

On Linux or Docker Desktop with Linux containers, Jenkins can use the host Docker engine through the Docker socket.

Run Jenkins:

```bash
docker run -d \
  --name jenkins \
  -p 8085:8080 \
  -p 50000:50000 \
  -v jenkins_home:/var/jenkins_home \
  -v /var/run/docker.sock:/var/run/docker.sock \
  jenkins/jenkins:lts
```

Then install the Docker CLI inside the Jenkins container or build a custom Jenkins image that includes Docker CLI.

A production Jenkins setup should use a controlled custom Jenkins image instead of manually installing tools inside a running container.

---

## 8. Test Pipeline Commands Locally

Before running Jenkins, you can test the same commands manually from the repository root.

### Backend

```bash
mvn test
mvn -DskipTests package
```

### Frontend

```bash
cd bank-frontend
npm ci
npm run build
npm run test:ci
```

### Docker Compose

From the repository root:

```bash
docker compose config --quiet
docker compose -f docker-compose.localstack.yml config --quiet
```

Start the stack on port `18080`:

```bash
API_GATEWAY_HOST_PORT=18080 docker compose up -d --build
```

In PowerShell:

```powershell
$env:API_GATEWAY_HOST_PORT = "18080"
docker compose up -d --build
```

Check containers:

```bash
docker compose ps
```

Check API Gateway health:

```bash
curl http://localhost:18080/actuator/health
```

Create a test account:

```bash
curl -X POST http://localhost:18080/api/accounts \
  -H "Content-Type: application/json" \
  -d '{"accountHolderName":"Jenkins Local Test","accountType":"SAVINGS","initialDeposit":100.00}'
```

Stop the stack:

```bash
docker compose down -v
```

---

## 9. What to Check When Pipeline Fails

### Docker Is Not Available

Error examples:

```text
docker: command not found
Cannot connect to the Docker daemon
```

Check:

```bash
docker --version
docker compose version
docker ps
```

Fix Docker access for the Jenkins user.

### Port Already in Use

If `8080` is already used, run with:

```bash
API_GATEWAY_HOST_PORT=18080
```

The implemented pipeline already uses this value.

### Frontend Test Fails Because Chrome Is Missing

The implemented pipeline installs Chromium inside the Node Docker container and sets:

```bash
CHROME_BIN=/usr/bin/chromium
```

If this fails, check the `Frontend Build and Tests` stage logs.

### Docker Compose Build Fails

The service Dockerfiles copy backend JAR files from `target/`.

Make sure this stage passed before Docker build:

```text
Package Backend JARs
```

### API Smoke Test Fails

Check service logs:

```bash
docker compose logs --tail=120 api-gateway
docker compose logs --tail=120 account-service
docker compose logs --tail=120 transaction-service
```

Common causes:

1. Kafka is still starting.
2. Eureka registration is not ready yet.
3. Database containers are unhealthy.
4. API Gateway did not route to a service.

---

## 10. Recommended CI/CD Flow

Use this process for every change:

1. Developer commits and pushes code.
2. Jenkins automatically starts the pipeline.
3. Jenkins runs backend and frontend tests.
4. Jenkins builds Docker images.
5. Jenkins starts the stack using Docker Compose.
6. Jenkins runs API smoke tests.
7. Jenkins cleans up containers and volumes.
8. If all stages pass, the code is ready for review or deployment.

For production deployment, add separate stages after the smoke test:

1. Push Docker images to a registry.
2. Deploy to Kubernetes, ECS, or another environment.
3. Run production health checks.
4. Notify the team.

Do not deploy to production from the same local smoke-test stage without adding approvals, environment separation, and secure credentials.

