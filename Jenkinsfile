pipeline {
    agent any

    options {
        timestamps()
        disableConcurrentBuilds()
    }

    environment {
        API_GATEWAY_HOST_PORT = '18080'
        MAVEN_CACHE_DIR = '.m2/repository'
    }

    stages {
        stage('Checkout') {
            steps {
                checkout scm
            }
        }

        stage('Verify Docker') {
            steps {
                sh '''
                    docker --version
                    docker compose version
                    curl --version
                '''
            }
        }

        stage('Backend Tests') {
            steps {
                script {
                    docker.image('maven:3.9.9-eclipse-temurin-17').inside("-v ${env.WORKSPACE}/.m2:/root/.m2") {
                        sh 'mvn -B test'
                    }
                }
            }
        }

        stage('Frontend Build and Tests') {
            steps {
                script {
                    docker.image('node:22-bookworm').inside('-u root') {
                        sh '''
                            apt-get update
                            apt-get install -y --no-install-recommends chromium
                            rm -rf /var/lib/apt/lists/*
                            export CHROME_BIN=/usr/bin/chromium
                            cd bank-frontend
                            npm ci
                            npm run build
                            npm run test:ci
                        '''
                    }
                }
            }
        }

        stage('Package Backend JARs') {
            steps {
                script {
                    docker.image('maven:3.9.9-eclipse-temurin-17').inside("-v ${env.WORKSPACE}/.m2:/root/.m2") {
                        sh 'mvn -B -DskipTests package'
                    }
                }
            }
        }

        stage('Validate Compose') {
            steps {
                sh '''
                    docker compose config --quiet
                    docker compose -f docker-compose.localstack.yml config --quiet
                '''
            }
        }

        stage('Build Docker Images') {
            steps {
                sh '''
                    docker compose build
                    docker build -t avs-bank-frontend:${BUILD_NUMBER} bank-frontend
                '''
            }
        }

        stage('Start Stack') {
            steps {
                sh '''
                    export API_GATEWAY_HOST_PORT="${API_GATEWAY_HOST_PORT}"
                    docker compose up -d
                    docker compose ps
                '''
            }
        }

        stage('Smoke Test APIs') {
            steps {
                sh '''
                    set -eu

                    echo "Waiting for API Gateway health endpoint..."
                    for i in $(seq 1 60); do
                        if curl -fsS "http://localhost:${API_GATEWAY_HOST_PORT}/actuator/health" >/tmp/api-health.json; then
                            cat /tmp/api-health.json
                            break
                        fi
                        if [ "$i" -eq 60 ]; then
                            echo "API Gateway did not become healthy in time"
                            docker compose logs --tail=120 api-gateway
                            exit 1
                        fi
                        sleep 5
                    done

                    echo "Creating smoke-test account..."
                    account_response=$(curl -fsS -X POST "http://localhost:${API_GATEWAY_HOST_PORT}/api/accounts" \
                        -H 'Content-Type: application/json' \
                        -d '{"accountHolderName":"Jenkins Smoke Test","accountType":"SAVINGS","initialDeposit":100.00}')
                    echo "$account_response"

                    account_number=$(echo "$account_response" | sed -n 's/.*"accountNumber":"\\([^"]*\\)".*/\\1/p')
                    if [ -z "$account_number" ]; then
                        echo "Could not read accountNumber from account response"
                        exit 1
                    fi

                    echo "Creating smoke-test deposit transaction..."
                    curl -fsS -X POST "http://localhost:${API_GATEWAY_HOST_PORT}/api/transactions" \
                        -H 'Content-Type: application/json' \
                        -d '{"accountNumber":"'"$account_number"'","type":"DEPOSIT","amount":25.00,"description":"Jenkins smoke deposit"}'

                    echo
                    echo "Verifying updated account..."
                    curl -fsS "http://localhost:${API_GATEWAY_HOST_PORT}/api/accounts/number/${account_number}"
                    echo
                '''
            }
        }
    }

    post {
        always {
            sh '''
                export API_GATEWAY_HOST_PORT="${API_GATEWAY_HOST_PORT}"
                docker compose ps || true
                docker compose down -v || true
            '''
            junit allowEmptyResults: true, testResults: '**/target/surefire-reports/*.xml'
        }
    }
}
