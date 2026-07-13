resource "google_service_account" "visionapp_runtime" {
  account_id   = var.runtime_service_account_id
  display_name = "VisionApp runtime (Workload Identity)"
}

# Vision has no dedicated product role like Translate/Speech — this is enough for API calls
resource "google_project_iam_member" "visionapp_service_usage_consumer" {
  project = var.project_id
  role    = "roles/serviceusage.serviceUsageConsumer"
  member  = "serviceAccount:${google_service_account.visionapp_runtime.email}"
}

resource "google_service_account_iam_member" "visionapp_workload_identity" {
  service_account_id = google_service_account.visionapp_runtime.name
  role               = "roles/iam.workloadIdentityUser"
  member             = "serviceAccount:${var.project_id}.svc.id.goog[${var.kubernetes_namespace}/${var.kubernetes_service_account}]"

  depends_on = [google_container_cluster.visionapp]
}
