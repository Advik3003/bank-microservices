output "eks_cluster_name" {
  description = "EKS cluster name"
  value       = aws_eks_cluster.main.name
}

output "eks_cluster_endpoint" {
  description = "EKS cluster API endpoint"
  value       = aws_eks_cluster.main.endpoint
}

output "account_db_endpoint" {
  description = "RDS endpoint for account database"
  value       = aws_db_instance.account_db.endpoint
}

output "transaction_db_endpoint" {
  description = "RDS endpoint for transaction database"
  value       = aws_db_instance.transaction_db.endpoint
}

output "msk_bootstrap_brokers" {
  description = "MSK Kafka bootstrap brokers"
  value       = aws_msk_cluster.main.bootstrap_brokers
}

output "ecr_repository_urls" {
  description = "ECR repository URLs for all services"
  value       = { for k, v in aws_ecr_repository.services : k => v.repository_url }
}

output "vpc_id" {
  description = "VPC ID"
  value       = aws_vpc.main.id
}
