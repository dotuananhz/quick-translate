pub fn init_lang_detect() {
    // https://crates.io/crates/lingua
    use lingua::{Language, LanguageDetectorBuilder};
    let languages = vec![
        Language::Chinese,
        Language::Japanese,
        Language::English,
        Language::Korean,
        Language::French,
        Language::Spanish,
        Language::German,
        Language::Russian,
        Language::Italian,
        Language::Portuguese,
        Language::Turkish,
        Language::Arabic,
        Language::Vietnamese,
        Language::Thai,
        Language::Indonesian,
        Language::Malay,
        Language::Hindi,
        Language::Mongolian,
        Language::Bokmal,
        Language::Nynorsk,
        Language::Persian,
        Language::Ukrainian,
    ];
    let detector = LanguageDetectorBuilder::from_languages(&languages).build();
    let _ = detector.detect_language_of("Hello Language");
}
#[tauri::command(async)]
pub fn lang_detect(text: String) -> String {
    use lingua::{Language, LanguageDetectorBuilder};
    let languages = vec![
        Language::Chinese,
        Language::Japanese,
        Language::English,
        Language::Korean,
        Language::French,
        Language::Spanish,
        Language::German,
        Language::Russian,
        Language::Italian,
        Language::Portuguese,
        Language::Turkish,
        Language::Arabic,
        Language::Vietnamese,
        Language::Thai,
        Language::Indonesian,
        Language::Malay,
        Language::Hindi,
        Language::Mongolian,
        Language::Bokmal,
        Language::Nynorsk,
        Language::Persian,
        Language::Ukrainian,
    ];
    let detector = LanguageDetectorBuilder::from_languages(&languages).build();
    // Empty when the text is too short or ambiguous to tell.
    let code = match detector.detect_language_of(text) {
        Some(Language::Chinese) => "zh_cn",
        Some(Language::Japanese) => "ja",
        Some(Language::English) => "en",
        Some(Language::Korean) => "ko",
        Some(Language::French) => "fr",
        Some(Language::Spanish) => "es",
        Some(Language::German) => "de",
        Some(Language::Russian) => "ru",
        Some(Language::Italian) => "it",
        Some(Language::Portuguese) => "pt_pt",
        Some(Language::Turkish) => "tr",
        Some(Language::Arabic) => "ar",
        Some(Language::Vietnamese) => "vi",
        Some(Language::Thai) => "th",
        Some(Language::Indonesian) => "id",
        Some(Language::Malay) => "ms",
        Some(Language::Hindi) => "hi",
        Some(Language::Mongolian) => "mn_cy",
        Some(Language::Bokmal) => "nb_no",
        Some(Language::Nynorsk) => "nn_no",
        Some(Language::Persian) => "fa",
        Some(Language::Ukrainian) => "uk",
        None => "",
    };
    code.to_string()
}
