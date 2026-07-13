resource "kubernetes_namespace" "visionapp" {
  metadata {
    name = var.kubernetes_namespace
  }

  depends_on = [google_container_cluster.visionapp]
}

resource "kubernetes_service_account" "visionapp" {
  metadata {
    name      = var.kubernetes_service_account
    namespace = kubernetes_namespace.visionapp.metadata[0].name
    annotations = {
      "iam.gke.io/gcp-service-account" = google_service_account.visionapp_runtime.email
    }
  }

  depends_on = [
    google_service_account_iam_member.visionapp_workload_identity,
  ]
}

resource "kubernetes_deployment" "visionapp" {
  metadata {
    name      = "visionapp"
    namespace = kubernetes_namespace.visionapp.metadata[0].name
    labels    = local.app_labels
  }

  wait_for_rollout = false

  spec {
    replicas = var.app_replicas

    selector {
      match_labels = local.app_labels
    }

    strategy {
      type = "RollingUpdate"

      rolling_update {
        max_surge       = "1"
        max_unavailable = "0"
      }
    }

    template {
      metadata {
        labels = local.app_labels
      }

      spec {
        service_account_name = kubernetes_service_account.visionapp.metadata[0].name

        container {
          name              = "visionapp"
          image             = local.app_image
          image_pull_policy = "IfNotPresent"

          port {
            container_port = var.container_port
          }

          env {
            name  = "VISIONAPP_HOST"
            value = "0.0.0.0"
          }

          env {
            name  = "VISIONAPP_PORT"
            value = tostring(var.container_port)
          }

          env {
            name  = "GOOGLE_CLOUD_PROJECT"
            value = var.project_id
          }

          readiness_probe {
            http_get {
              path = "/healthz"
              port = var.container_port
            }
            initial_delay_seconds = 5
            period_seconds        = 10
          }

          liveness_probe {
            http_get {
              path = "/healthz"
              port = var.container_port
            }
            initial_delay_seconds = 15
            period_seconds        = 20
          }

          resources {
            requests = {
              cpu    = "250m"
              memory = "256Mi"
            }
            limits = {
              cpu    = "500m"
              memory = "512Mi"
            }
          }
        }
      }
    }
  }

  depends_on = [kubernetes_service_account.visionapp]
}

resource "kubernetes_service" "visionapp" {
  metadata {
    name      = "visionapp"
    namespace = kubernetes_namespace.visionapp.metadata[0].name
    labels    = local.app_labels
  }

  spec {
    type = "LoadBalancer"

    selector = local.app_labels

    port {
      name        = "http"
      port        = var.service_port
      target_port = var.container_port
    }
  }

  depends_on = [kubernetes_deployment.visionapp]
}

resource "kubernetes_horizontal_pod_autoscaler_v2" "visionapp" {
  metadata {
    name      = "visionapp"
    namespace = kubernetes_namespace.visionapp.metadata[0].name
  }

  spec {
    min_replicas = var.hpa_min_replicas
    max_replicas = var.hpa_max_replicas

    scale_target_ref {
      api_version = "apps/v1"
      kind        = "Deployment"
      name        = kubernetes_deployment.visionapp.metadata[0].name
    }

    metric {
      type = "Resource"

      resource {
        name = "cpu"

        target {
          type                = "Utilization"
          average_utilization = var.hpa_target_cpu_utilization
        }
      }
    }
  }

  depends_on = [kubernetes_deployment.visionapp]
}
