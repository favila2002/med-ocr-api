variable "project_id" {
  description = "Google Cloud project ID."
  type        = string
}

variable "region" {
  description = "Google Cloud region for regional resources."
  type        = string
  default     = "us-central1"
}

variable "cluster_name" {
  description = "Name of the GKE Autopilot cluster."
  type        = string
  default     = "visionapp"
}

variable "artifact_registry_repo" {
  description = "Artifact Registry repository ID for VisionApp images."
  type        = string
  default     = "visionapp"
}

variable "kubernetes_namespace" {
  description = "Kubernetes namespace used by the VisionApp deployment."
  type        = string
  default     = "visionapp"
}

variable "kubernetes_service_account" {
  description = "Kubernetes service account name used for Workload Identity."
  type        = string
  default     = "visionapp"
}

variable "runtime_service_account_id" {
  description = "Google service account ID for the VisionApp runtime workload."
  type        = string
  default     = "visionapp-runtime"
}

variable "vpc_name" {
  description = "Name of the custom VPC for GKE."
  type        = string
  default     = "visionapp-vpc"
}

variable "subnet_name" {
  description = "Name of the GKE subnetwork."
  type        = string
  default     = "visionapp-subnet"
}

variable "subnet_cidr" {
  description = "Primary CIDR range for the GKE subnetwork."
  type        = string
  default     = "10.40.0.0/24"
}

variable "pods_cidr" {
  description = "Secondary CIDR range for GKE pods."
  type        = string
  default     = "10.50.0.0/16"
}

variable "services_cidr" {
  description = "Secondary CIDR range for GKE services."
  type        = string
  default     = "10.60.0.0/20"
}
