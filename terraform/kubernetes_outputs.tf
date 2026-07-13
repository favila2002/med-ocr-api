output "kubernetes_namespace" {
  description = "Kubernetes namespace for VisionApp."
  value       = kubernetes_namespace.visionapp.metadata[0].name
}

output "kubernetes_service_account" {
  description = "Kubernetes service account name for VisionApp."
  value       = kubernetes_service_account.visionapp.metadata[0].name
}

output "app_image" {
  description = "Container image used by the VisionApp deployment."
  value       = local.app_image
}

output "visionapp_service_name" {
  description = "Kubernetes Service name for VisionApp."
  value       = kubernetes_service.visionapp.metadata[0].name
}

output "visionapp_load_balancer_command" {
  description = "Command to get the external IP of the VisionApp LoadBalancer."
  value       = "kubectl get service visionapp -n ${var.kubernetes_namespace} -o jsonpath=\"{.status.loadBalancer.ingress[0].ip}\""
}

output "visionapp_health_url_command" {
  description = "Command to print the health check URL once the LoadBalancer IP is ready."
  value       = "for /f %i in ('kubectl get service visionapp -n ${var.kubernetes_namespace} -o jsonpath=\"{.status.loadBalancer.ingress[0].ip}\"') do @echo http://%i/healthz"
}

output "visionapp_hpa_name" {
  description = "HorizontalPodAutoscaler name for VisionApp."
  value       = kubernetes_horizontal_pod_autoscaler_v2.visionapp.metadata[0].name
}
