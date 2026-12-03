mod datos;

use std::sync::OnceLock;
use std::time::Duration;

#[tauri::command]
fn app_info() -> String {
    format!("VistaLocal {}", env!("CARGO_PKG_VERSION"))
}

/// Respuesta de Yahoo tal cual: el frontend interpreta el JSON igual que con `fetch`.
#[derive(serde::Serialize)]
struct RespuestaYahoo {
    estado: u16,
    cuerpo: String,
}

fn cliente() -> &'static reqwest::Client {
    static CLIENTE: OnceLock<reqwest::Client> = OnceLock::new();
    CLIENTE.get_or_init(|| {
        reqwest::Client::builder()
            // Yahoo rechaza peticiones sin un User-Agent de navegador.
            .user_agent("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36")
            .timeout(Duration::from_secs(20))
            .build()
            .expect("no se pudo crear el cliente HTTP")
    })
}

/// Descarga datos de Yahoo Finance desde el proceso nativo.
///
/// En el navegador esto lo hace el proxy de Vite; en la app instalada no hay
/// servidor de desarrollo y el WebView no puede llamar a Yahoo directamente
/// (CORS), así que la petición sale desde Rust. Solo se permiten las dos rutas
/// que usa la app, para que el comando no sirva para pedir otras URLs.
#[tauri::command]
async fn yahoo(servicio: String, ruta: String) -> Result<RespuestaYahoo, String> {
    let (host, prefijo) = match servicio.as_str() {
        "mercado" => ("https://query1.finance.yahoo.com", "/v8/finance/chart/"),
        "buscar" => ("https://query2.finance.yahoo.com", "/v1/finance/search?"),
        _ => return Err(format!("Servicio desconocido: {servicio}")),
    };
    if !ruta.starts_with(prefijo) || ruta.contains("..") || ruta.contains('#') {
        return Err("Ruta no permitida".into());
    }
    let respuesta = cliente()
        .get(format!("{host}{ruta}"))
        .header(reqwest::header::ACCEPT, "application/json")
        .send()
        .await
        .map_err(|error| {
            if error.is_timeout() {
                "Yahoo Finance tarda demasiado en responder. Prueba de nuevo.".to_string()
            } else {
                "Sin conexión con Yahoo Finance. Revisa tu conexión a Internet.".to_string()
            }
        })?;
    let estado = respuesta.status().as_u16();
    let cuerpo = respuesta
        .text()
        .await
        .map_err(|_| "La respuesta de Yahoo Finance llegó incompleta.".to_string())?;
    Ok(RespuestaYahoo { estado, cuerpo })
}

/// Última versión publicada en GitHub (p. ej. "v0.4.0"), para avisar de actualizaciones.
#[tauri::command]
async fn ultima_version() -> Result<String, String> {
    #[derive(serde::Deserialize)]
    struct Lanzamiento {
        tag_name: String,
    }
    let respuesta = cliente()
        .get("https://api.github.com/repos/InversorIbex/analisislocal/releases/latest")
        .header(reqwest::header::ACCEPT, "application/vnd.github+json")
        .send()
        .await
        .map_err(|_| "Sin conexión con GitHub.".to_string())?;
    if !respuesta.status().is_success() {
        return Err(format!("GitHub respondió {}", respuesta.status()));
    }
    let texto = respuesta.text().await.map_err(|_| "Respuesta de GitHub incompleta.".to_string())?;
    let lanzamiento: Lanzamiento = serde_json::from_str(&texto).map_err(|_| "Respuesta de GitHub no válida.".to_string())?;
    Ok(lanzamiento.tag_name)
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_notification::init())
        .invoke_handler(tauri::generate_handler![
            app_info,
            yahoo,
            ultima_version,
            datos::datos_leer_todo,
            datos::datos_guardar,
            datos::datos_borrar,
            datos::datos_carpeta,
            datos::datos_abrir_carpeta,
            datos::datos_exportar,
            datos::cache_leer,
            datos::cache_guardar,
            datos::captura_guardar,
        ])
        .run(tauri::generate_context!())
        .expect("error al iniciar VistaLocal");
}
