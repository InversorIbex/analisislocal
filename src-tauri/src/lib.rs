mod datos;

use std::sync::OnceLock;
use std::time::Duration;

use tauri::menu::{Menu, MenuItem};
use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};
use tauri::{AppHandle, Emitter, Manager, Runtime};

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
    let (host, prefijos): (&str, &[&str]) = match servicio.as_str() {
        "mercado" => ("https://query1.finance.yahoo.com", &["/v8/finance/chart/"]),
        // Segundo servidor de Yahoo: se usa si el primero falla.
        "mercado2" => ("https://query2.finance.yahoo.com", &["/v8/finance/chart/"]),
        "buscar" => ("https://query2.finance.yahoo.com", &["/v1/finance/search?"]),
        // Reserva gratuita para criptomonedas (API pública de Binance, sin clave).
        "binance" => ("https://api.binance.com", &["/api/v3/klines?"]),
        // Proveedores con clave gratuita del usuario (la clave va en la ruta).
        "twelvedata" => ("https://api.twelvedata.com", &["/time_series?"]),
        "alphavantage" => ("https://www.alphavantage.co", &["/query?"]),
        "finnhub" => ("https://finnhub.io", &["/api/v1/stock/candle?"]),
        "tiingo" => ("https://api.tiingo.com", &["/tiingo/daily/", "/iex/"]),
        _ => return Err(format!("Servicio desconocido: {servicio}")),
    };
    if !prefijos.iter().any(|prefijo| ruta.starts_with(prefijo)) || ruta.contains("..") || ruta.contains('#') {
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

/// Vuelve a enseñar la ventana principal (desde la bandeja del sistema).
fn mostrar_ventana<R: Runtime>(app: &AppHandle<R>) {
    if let Some(ventana) = app.get_webview_window("main") {
        let _ = ventana.unminimize();
        let _ = ventana.show();
        let _ = ventana.set_focus();
    }
}

/// Cierra la app de verdad (la ventana puede estar oculta en la bandeja).
#[tauri::command]
fn salir_app<R: Runtime>(app: AppHandle<R>) {
    app.exit(0);
}

/// Icono en la bandeja del sistema: con alertas activas, cerrar la ventana la
/// oculta y VistaLocal sigue vigilando. Desde aquí se vuelve a abrir o se sale.
fn crear_bandeja<R: Runtime>(app: &AppHandle<R>) -> tauri::Result<()> {
    let abrir = MenuItem::with_id(app, "abrir", "Abrir VistaLocal", true, None::<&str>)?;
    let salir = MenuItem::with_id(app, "salir", "Salir", true, None::<&str>)?;
    let menu = Menu::with_items(app, &[&abrir, &salir])?;
    let mut bandeja = TrayIconBuilder::with_id("principal")
        .tooltip("VistaLocal")
        .menu(&menu)
        .show_menu_on_left_click(false)
        .on_menu_event(|app, evento| match evento.id.as_ref() {
            "abrir" => mostrar_ventana(app),
            "salir" => {
                // La app guarda lo pendiente y llama a `salir_app`; si no
                // responde en unos segundos, se sale igualmente.
                let _ = app.emit("vistalocal://salir", ());
                let app = app.clone();
                std::thread::spawn(move || {
                    std::thread::sleep(Duration::from_secs(4));
                    app.exit(0);
                });
            }
            _ => {}
        })
        .on_tray_icon_event(|bandeja, evento| {
            if let TrayIconEvent::Click { button: MouseButton::Left, button_state: MouseButtonState::Up, .. } = evento {
                mostrar_ventana(bandeja.app_handle());
            }
        });
    if let Some(icono) = app.default_window_icon() {
        bandeja = bandeja.icon(icono.clone());
    }
    bandeja.build(app)?;
    Ok(())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_notification::init())
        .setup(|app| {
            crear_bandeja(app.handle())?;
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            app_info,
            salir_app,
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
