import java.util.Properties

plugins {
    alias(libs.plugins.android.application)
    alias(libs.plugins.kotlin.android)
    alias(libs.plugins.kotlin.compose)
    alias(libs.plugins.kotlin.serialization)
    alias(libs.plugins.ksp)
}

fun loadProperties(name: String) = Properties().apply {
    val file = rootProject.file(name)
    if (file.exists()) file.reader(Charsets.UTF_8).use { load(it) }
}

// İki dosya da .gitignore'dadır, depoya girmez (bkz. *.properties.example).
// keystore.properties: her sürümün aynı anahtarla imzalanmasını sağlar. Anahtar değişirse
// Android güncellemeyi reddeder ve uygulamayı silmek (= anıları kaybetmek) gerekir.
val signing = loadProperties("keystore.properties")
val family = loadProperties("family.properties")

android {
    namespace = "com.tinymuseum.app"
    compileSdk = 36

    defaultConfig {
        applicationId = "com.tinymuseum.app" // Asla değiştirmeyin: değişirse yeni bir uygulama sayılır.
        minSdk = 26
        targetSdk = 36
        versionCode = 1 // Her yeni sürümde 1 artırın.
        versionName = "1.0.0"
        testInstrumentationRunner = "androidx.test.runner.AndroidJUnitRunner"
        val children = family.getProperty("children", "1. Çocuk:lilac,2. Çocuk:sage")
        buildConfigField("String", "SEED_CHILDREN", "\"${children.replace("\\", "").replace("\"", "")}\"")
    }

    signingConfigs {
        if (signing.containsKey("storeFile")) {
            create("personal") {
                storeFile = rootProject.file(signing.getProperty("storeFile"))
                storePassword = signing.getProperty("storePassword")
                keyAlias = signing.getProperty("keyAlias")
                keyPassword = signing.getProperty("keyPassword")
            }
        }
    }

    buildTypes {
        val personal = signingConfigs.findByName("personal")
        debug { if (personal != null) signingConfig = personal }
        release {
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"), "proguard-rules.pro")
            signingConfig = personal ?: signingConfigs.getByName("debug")
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    buildFeatures {
        compose = true
        buildConfig = true
    }
    androidResources { localeFilters += listOf("tr", "en") }
    packaging { resources.excludes += "/META-INF/{AL2.0,LGPL2.1}" }
    testOptions.unitTests {
        isIncludeAndroidResources = true
        all {
            it.maxHeapSize = "3g"
            it.systemProperty("robolectric.pixelCopyRenderMode", "hardware")
            System.getProperty("screenshots")?.let { dir -> it.systemProperty("screenshots", dir) }
        }
    }
    lint { disable += setOf("GradleDependency", "NewerVersionAvailable", "OldTargetApi") }
}

ksp { arg("room.schemaLocation", "$projectDir/schemas") }

kotlin {
    compilerOptions {
        jvmTarget.set(org.jetbrains.kotlin.gradle.dsl.JvmTarget.JVM_17)
        optIn.addAll(
            "androidx.compose.material3.ExperimentalMaterial3Api",
            "androidx.compose.foundation.ExperimentalFoundationApi",
            "androidx.compose.foundation.layout.ExperimentalLayoutApi",
        )
    }
}

dependencies {
    implementation(libs.androidx.core)
    implementation(libs.androidx.activity)
    implementation(libs.androidx.lifecycle.vm)
    implementation(libs.androidx.lifecycle.runtime)
    implementation(libs.androidx.navigation)
    implementation(platform(libs.compose.bom))
    implementation(libs.compose.ui)
    implementation(libs.compose.foundation)
    implementation(libs.compose.material3)
    implementation(libs.room.runtime)
    implementation(libs.room.ktx)
    ksp(libs.room.compiler)
    implementation(libs.media3.exoplayer)
    implementation(libs.media3.ui)
    implementation(libs.work.runtime)
    implementation(libs.biometric)
    implementation(libs.exif)
    implementation(libs.coil.compose)
    implementation(libs.serialization.json)
    implementation(libs.coroutines.android)

    testImplementation(libs.junit)
    testImplementation(libs.robolectric)
    testImplementation(libs.androidx.test.core)
    testImplementation(libs.androidx.test.junit)
    testImplementation(libs.coroutines.test)
    testImplementation(platform(libs.compose.bom))
    testImplementation(libs.compose.test.junit4)
    debugImplementation(libs.compose.test.manifest)
}
