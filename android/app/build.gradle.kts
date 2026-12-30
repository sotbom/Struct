plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

// The one place that says where updates come from. Only the emulator check sets another address
val updates = providers.environmentVariable("UPDATE_ADDRESS").orNull ?: "https://github.com/sotbom/struct/releases/download/updates/latest.json"
val build = providers.environmentVariable("BUILD_NUMBER").orNull?.toInt() ?: 1

android {
    namespace = "com.sotbom.struct.test"
    compileSdk = 35
    defaultConfig {
        applicationId = "com.sotbom.struct.test"
        minSdk = 30
        targetSdk = 35
        versionCode = build
        versionName = "0.1.$build"
        buildConfigField("String", "UPDATE_ADDRESS", "\"$updates\"")
        // the public half of the key that signs new pages. See ../pages.py
        buildConfigField("String", "PAGES_KEY", "\"${providers.environmentVariable("PAGES_KEY").orNull.orEmpty()}\"")
        manifestPlaceholders["cleartext"] = updates.startsWith("http://")
    }
    buildFeatures { buildConfig = true }
    // Test builds only. The key is made during the build and is never in this public repo. See ../key.py
    signingConfigs {
        create("test") {
            storeFile = providers.environmentVariable("KEYSTORE").orNull?.let { file(it) }
            storePassword = providers.environmentVariable("KEYSTORE_PASSWORD").orNull
            keyAlias = "test"
            keyPassword = providers.environmentVariable("KEYSTORE_PASSWORD").orNull
        }
    }
    buildTypes {
        release {
            signingConfig = signingConfigs["test"]
            isMinifyEnabled = false
        }
    }
    compileOptions { sourceCompatibility = JavaVersion.VERSION_17; targetCompatibility = JavaVersion.VERSION_17 }
    kotlinOptions { jvmTarget = "17" }
    // The list of libraries that Android adds for Google Play is encrypted. A private app has no use for it
    dependenciesInfo { includeInApk = false; includeInBundle = false }
}

// The design comes from the repo's own prototype folder, so a new version of it only needs a new build
val prototype = tasks.register<Copy>("copyPrototype") {
    from(rootProject.file("../prototype")) { exclude("tests/**", "look/**", "**/*.md", "**/.*") }
    into(layout.buildDirectory.dir("prototype/prototype"))
    doFirst { require(rootProject.file("../prototype/index.html").exists()) { "prototype/index.html is missing" } }
}
android.sourceSets["main"].assets.srcDir(layout.buildDirectory.dir("prototype"))
tasks.named("preBuild") { dependsOn(prototype) }
