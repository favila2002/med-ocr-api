resource "google_container_cluster" "visionapp" {
  name     = var.cluster_name
  location = var.region

  network    = google_compute_network.visionapp.name
  subnetwork = google_compute_subnetwork.visionapp.name

  enable_autopilot    = true
  deletion_protection = false

  ip_allocation_policy {
    cluster_secondary_range_name  = "pods"
    services_secondary_range_name = "services"
  }

  workload_identity_config {
    workload_pool = "${var.project_id}.svc.id.goog"
  }

  release_channel {
    channel = "REGULAR"
  }

  depends_on = [
    google_project_service.required,
    google_compute_subnetwork.visionapp,
  ]
}
