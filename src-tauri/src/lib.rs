pub fn run() {
    tauri::Builder::default()
        .run(tauri::generate_context!())
        .expect("Kunde inte starta Nynässkolan Matsedel");
}
