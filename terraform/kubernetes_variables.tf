variable "app_image" {
  description = "Container image for the VisionApp deployment."
  type        = string
  default     = ""
}

variable "app_replicas" {
  description = "Initial number of VisionApp pods (HPA may change this)."
  type        = number
  default     = 1
}

variable "service_port" {
  description = "Port exposed by the Kubernetes Service."
  type        = number
  default     = 80
}

variable "container_port" {
  description = "Port the VisionApp container listens on."
  type        = number
  default     = 8080
}

variable "hpa_min_replicas" {
  description = "Minimum replicas for the HorizontalPodAutoscaler."
  type        = number
  default     = 1
}

variable "hpa_max_replicas" {
  description = "Maximum replicas for the HorizontalPodAutoscaler."
  type        = number
  default     = 3
}

variable "hpa_target_cpu_utilization" {
  description = "Target average CPU utilization percentage for autoscaling."
  type        = number
  default     = 70
}

locals {
  app_image = var.app_image != "" ? var.app_image : "${local.docker_image_prefix}/visionapp:latest"
  app_labels = {
    app = "visionapp"
  }
}
