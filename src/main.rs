use actix_web::{web, App, HttpResponse, HttpServer, Responder};
use actix_cors::Cors;
use serde::{Deserialize, Serialize};
use std::sync::Mutex;
use uuid::Uuid;

mod models;
mod handlers;
mod config;

use models::{AppState, Participant};
use handlers::{health_check, get_participants, add_participant, get_participant_by_id};
use config::Config;

#[actix_web::main]
async fn main() -> std::io::Result<()> {
    env_logger::init_from_env(env_logger::Env::new().default_filter_or("info"));
    dotenv::dotenv().ok();

    let config = Config::from_env();
    let host = config.host.clone();
    let port = config.port;

    log::info!("Starting Cypherpunk Backend Server");
    log::info!("Server will run on {}:{}", host, port);

    let app_state = web::Data::new(AppState {
        participants: Mutex::new(Vec::new()),
    });

    HttpServer::new(move || {
        let cors = Cors::default()
            .allow_any_origin()
            .allow_any_method()
            .allow_any_header()
            .max_age(3600);

        App::new()
            .wrap(cors)
            .wrap(actix_web::middleware::Logger::default())
            .app_data(app_state.clone())
            .route("/health", web::get().to(health_check))
            .route("/api/participants", web::get().to(get_participants))
            .route("/api/participants", web::post().to(add_participant))
            .route("/api/participants/{id}", web::get().to(get_participant_by_id))
    })
    .bind((host.as_str(), port))?
    .run()
    .await
}
