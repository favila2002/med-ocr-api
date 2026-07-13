output "project_id" {
  description = "Google Cloud project ID."
  value       = var.project_id
}

output "region" {
  description = "Primary Google Cloud region."
  value       = var.region
}

output "enabled_apis" {
  description = "APIs enabled for VisionApp."
  value       = sort([for api in google_project_service.required : api.service])
}

output "vpc_name" {
  description = "Custom VPC name used by GKE."
  value       = google_compute_network.visionapp.name
}

output "subnet_name" {
  description = "Subnetwork name used by GKE."
  value       = google_compute_subnetwork.visionapp.name
}

output "artifact_registry_repository" {
  description = "Artifact Registry repository resource name."
  value       = google_artifact_registry_repository.visionapp.name
}

output "docker_image_prefix" {
  description = "Prefix for Docker images pushed to Artifact Registry."
  value       = local.docker_image_prefix
}

output "example_image" {
  description = "Example fully qualified image name for VisionApp."
  value       = "${local.docker_image_prefix}/visionapp:latest"
}

output "gke_cluster_name" {
  description = "GKE Autopilot cluster name."
  value       = google_container_cluster.visionapp.name
}

output "gke_cluster_location" {
  description = "GKE cluster location."
  value       = google_container_cluster.visionapp.location
}

output "gke_cluster_endpoint" {
  description = "GKE cluster API endpoint."
  value       = google_container_cluster.visionapp.endpoint
  sensitive   = true
}

output "workload_identity_pool" {
  description = "Workload Identity pool used by the cluster."
  value       = google_container_cluster.visionapp.workload_identity_config[0].workload_pool
}

output "runtime_service_account_email" {
  description = "Google service account email used by the VisionApp pod via Workload Identity."
  value       = google_service_account.visionapp_runtime.email
}

output "kubernetes_service_account_annotation" {
  description = "Annotation on the Kubernetes service account for Workload Identity."
  value       = "iam.gke.io/gcp-service-account: ${google_service_account.visionapp_runtime.email}"
}

output "get_gke_credentials_command" {
  description = "Command to configure kubectl for the cluster."
  value       = "gcloud container clusters get-credentials ${google_container_cluster.visionapp.name} --region ${var.region} --project ${var.project_id}"
}
