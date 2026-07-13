resource "google_artifact_registry_repository" "visionapp" {
  location      = local.artifact_registry_location
  repository_id = var.artifact_registry_repo
  description   = "VisionApp container images"
  format        = "DOCKER"

  depends_on = [google_project_service.required]
}
