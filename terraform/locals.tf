locals {
  required_apis = toset([
    "artifactregistry.googleapis.com",
    "cloudresourcemanager.googleapis.com",
    "compute.googleapis.com",
    "container.googleapis.com",
    "iam.googleapis.com",
    "iamcredentials.googleapis.com",
    "vision.googleapis.com",
  ])

  artifact_registry_location = var.region
  docker_image_prefix        = "${var.region}-docker.pkg.dev/${var.project_id}/${var.artifact_registry_repo}"
}
