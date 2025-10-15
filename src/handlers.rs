use actix_web::{web, HttpResponse, Responder};
use chrono::Utc;
use uuid::Uuid;

use crate::models::{AppState, Participant, ParticipantStatus, CreateParticipantRequest, ApiResponse};

pub async fn health_check() -> impl Responder {
    HttpResponse::Ok().json(serde_json::json!({
        "status": "ok",
        "timestamp": Utc::now(),
        "service": "cypherpunk-backend"
    }))
}

pub async fn get_participants(state: web::Data<AppState>) -> impl Responder {
    let participants = state.participants.lock().unwrap();
    HttpResponse::Ok().json(ApiResponse::success(participants.clone()))
}

pub async fn add_participant(
    state: web::Data<AppState>,
    req: web::Json<CreateParticipantRequest>,
) -> impl Responder {
    let mut participants = state.participants.lock().unwrap();

    let new_participant = Participant {
        id: Uuid::new_v4().to_string(),
        username: req.username.clone(),
        avatar_url: req.avatar_url.clone(),
        registered_at: Utc::now(),
        status: ParticipantStatus::Registered,
    };

    participants.push(new_participant.clone());

    HttpResponse::Created().json(ApiResponse::success(new_participant))
}

pub async fn get_participant_by_id(
    state: web::Data<AppState>,
    path: web::Path<String>,
) -> impl Responder {
    let participants = state.participants.lock().unwrap();
    let id = path.into_inner();

    match participants.iter().find(|p| p.id == id) {
        Some(participant) => HttpResponse::Ok().json(ApiResponse::success(participant.clone())),
        None => HttpResponse::NotFound().json(ApiResponse::<()>::error(
            format!("Participant with id {} not found", id)
        )),
    }
}
