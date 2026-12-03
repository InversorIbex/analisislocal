//! Datos del usuario en archivos de su ordenador.
//!
//! - `Documentos/VistaLocal/datos/`: un JSON por cada cosa guardada (dibujos de
//!   cada gráfico, indicadores, lista de seguimiento, ajustes…). El usuario puede
//!   verlos y copiarlos.
//! - `Documentos/VistaLocal/copias/`: copias de seguridad exportadas desde la app.
//! - Carpeta de caché de la app: últimas velas descargadas, para ver los gráficos
//!   sin conexión. Se puede borrar sin perder nada.

use std::collections::HashMap;
use std::fs;
use std::io::Write;
use std::path::{Path, PathBuf};

use tauri::{AppHandle, Manager, Runtime};
use tauri_plugin_opener::OpenerExt;

fn carpeta_base<R: Runtime>(app: &AppHandle<R>) -> Result<PathBuf, String> {
    let base = app
        .path()
        .document_dir()
        .or_else(|_| app.path().app_data_dir())
        .map_err(|_| "No se encuentra la carpeta Documentos.".to_string())?;
    Ok(base.join("VistaLocal"))
}

fn carpeta<R: Runtime>(app: &AppHandle<R>, sub: &str) -> Result<PathBuf, String> {
    let ruta = carpeta_base(app)?.join(sub);
    fs::create_dir_all(&ruta).map_err(|e| format!("No se puede crear la carpeta {}: {e}", ruta.display()))?;
    Ok(ruta)
}

fn carpeta_cache<R: Runtime>(app: &AppHandle<R>) -> Result<PathBuf, String> {
    let ruta = app
        .path()
        .app_cache_dir()
        .map_err(|_| "No se encuentra la carpeta de caché.".to_string())?
        .join("velas");
    fs::create_dir_all(&ruta).map_err(|e| format!("No se puede crear la caché: {e}"))?;
    Ok(ruta)
}

/// Solo nombres de archivo sencillos: nada de rutas ni `..`.
fn nombre_valido(nombre: &str) -> Result<(), String> {
    let ok = !nombre.is_empty()
        && nombre.len() <= 200
        && !nombre.starts_with('.')
        && nombre
            .chars()
            .all(|c| c.is_ascii_alphanumeric() || matches!(c, '.' | '_' | '-' | '%'));
    if ok {
        Ok(())
    } else {
        Err(format!("Nombre de archivo no válido: {nombre}"))
    }
}

/// Escribe primero en un temporal y luego lo renombra: si se corta la luz a
/// mitad, el archivo anterior sigue intacto.
fn escribir_seguro(ruta: &Path, contenido: &str) -> Result<(), String> {
    let temporal = ruta.with_extension("json.tmp");
    let mut archivo = fs::File::create(&temporal).map_err(|e| format!("No se puede guardar {}: {e}", ruta.display()))?;
    archivo
        .write_all(contenido.as_bytes())
        .and_then(|_| archivo.sync_all())
        .map_err(|e| format!("No se puede guardar {}: {e}", ruta.display()))?;
    drop(archivo);
    fs::rename(&temporal, ruta).map_err(|e| format!("No se puede guardar {}: {e}", ruta.display()))
}

/// Lee todos los datos guardados (nombre de archivo sin `.json` → contenido).
#[tauri::command]
pub fn datos_leer_todo<R: Runtime>(app: AppHandle<R>) -> Result<HashMap<String, String>, String> {
    let ruta = carpeta(&app, "datos")?;
    let mut salida = HashMap::new();
    let entradas = fs::read_dir(&ruta).map_err(|e| format!("No se puede leer {}: {e}", ruta.display()))?;
    for entrada in entradas.flatten() {
        let camino = entrada.path();
        if camino.extension().and_then(|e| e.to_str()) != Some("json") {
            continue;
        }
        let Some(nombre) = camino.file_stem().and_then(|s| s.to_str()) else { continue };
        if nombre_valido(nombre).is_err() {
            continue;
        }
        if let Ok(contenido) = fs::read_to_string(&camino) {
            salida.insert(nombre.to_string(), contenido);
        }
    }
    Ok(salida)
}

#[tauri::command]
pub fn datos_guardar<R: Runtime>(app: AppHandle<R>, nombre: String, contenido: String) -> Result<(), String> {
    nombre_valido(&nombre)?;
    escribir_seguro(&carpeta(&app, "datos")?.join(format!("{nombre}.json")), &contenido)
}

#[tauri::command]
pub fn datos_borrar<R: Runtime>(app: AppHandle<R>, nombre: String) -> Result<(), String> {
    nombre_valido(&nombre)?;
    let ruta = carpeta(&app, "datos")?.join(format!("{nombre}.json"));
    match fs::remove_file(&ruta) {
        Ok(()) => Ok(()),
        Err(e) if e.kind() == std::io::ErrorKind::NotFound => Ok(()),
        Err(e) => Err(format!("No se puede borrar {}: {e}", ruta.display())),
    }
}

/// Ruta de la carpeta de datos, para enseñarla al usuario.
#[tauri::command]
pub fn datos_carpeta<R: Runtime>(app: AppHandle<R>) -> Result<String, String> {
    Ok(carpeta_base(&app)?.display().to_string())
}

/// Abre la carpeta `Documentos/VistaLocal` (o la de copias) en el explorador.
#[tauri::command]
pub fn datos_abrir_carpeta<R: Runtime>(app: AppHandle<R>, copias: bool) -> Result<(), String> {
    let ruta = if copias { carpeta(&app, "copias")? } else { carpeta(&app, "datos")?.parent().map(Path::to_path_buf).unwrap_or_default() };
    app.opener()
        .open_path(ruta.display().to_string(), None::<&str>)
        .map_err(|e| format!("No se puede abrir la carpeta: {e}"))
}

/// Guarda una copia de seguridad en `Documentos/VistaLocal/copias` y devuelve su ruta.
#[tauri::command]
pub fn datos_exportar<R: Runtime>(app: AppHandle<R>, nombre: String, contenido: String) -> Result<String, String> {
    nombre_valido(&nombre)?;
    let ruta = carpeta(&app, "copias")?.join(format!("{nombre}.json"));
    escribir_seguro(&ruta, &contenido)?;
    Ok(ruta.display().to_string())
}

/// Guarda una captura PNG en `Documentos/VistaLocal/capturas` y devuelve su ruta.
#[tauri::command]
pub fn captura_guardar<R: Runtime>(app: AppHandle<R>, nombre: String, contenido: Vec<u8>) -> Result<String, String> {
    nombre_valido(&nombre)?;
    let ruta = carpeta(&app, "capturas")?.join(format!("{nombre}.png"));
    fs::write(&ruta, contenido).map_err(|e| format!("No se puede guardar la captura: {e}"))?;
    Ok(ruta.display().to_string())
}

#[tauri::command]
pub fn cache_leer<R: Runtime>(app: AppHandle<R>, nombre: String) -> Result<Option<String>, String> {
    nombre_valido(&nombre)?;
    let ruta = carpeta_cache(&app)?.join(format!("{nombre}.json"));
    Ok(fs::read_to_string(ruta).ok())
}

#[tauri::command]
pub fn cache_guardar<R: Runtime>(app: AppHandle<R>, nombre: String, contenido: String) -> Result<(), String> {
    nombre_valido(&nombre)?;
    escribir_seguro(&carpeta_cache(&app)?.join(format!("{nombre}.json")), &contenido)
}

#[cfg(test)]
mod pruebas {
    use super::nombre_valido;

    #[test]
    fn nombres() {
        assert!(nombre_valido("vistalocal.dibujos.v2.AAPL%7C1D").is_ok());
        assert!(nombre_valido("../secreto").is_err());
        assert!(nombre_valido("a/b").is_err());
        assert!(nombre_valido(".oculto").is_err());
        assert!(nombre_valido("").is_err());
    }
}
