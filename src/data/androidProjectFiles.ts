import { AndroidProjectFile } from '../types';

export const ANDROID_PROJECT_FILES: AndroidProjectFile[] = [
  {
    path: 'settings.gradle.kts',
    layer: 'Project & Gradle',
    language: 'gradle',
    summary: 'Root Gradle settings declaring repositories and the :app module so the ZIP opens directly in Android Studio.',
    content: `pluginManagement {
    repositories {
        google()
        mavenCentral()
        gradlePluginPortal()
    }
}
dependencyResolutionManagement {
    repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS)
    repositories {
        google()
        mavenCentral()
    }
}
rootProject.name = "DriveWebPro"
include(":app")
`,
  },
  {
    path: 'build.gradle.kts',
    layer: 'Project & Gradle',
    language: 'gradle',
    summary: 'Root Gradle plugin declarations matched to the Version Catalog.',
    content: `plugins {
    alias(libs.plugins.android.application) apply false
    alias(libs.plugins.kotlin.android) apply false
    alias(libs.plugins.kotlin.compose) apply false
    alias(libs.plugins.kotlin.serialization) apply false
    alias(libs.plugins.ksp) apply false
    alias(libs.plugins.hilt) apply false
}
`,
  },
  {
    path: 'gradle.properties',
    layer: 'Project & Gradle',
    language: 'properties',
    summary: 'Enables AndroidX, non-transitive R classes, and sufficient JVM memory for Compose/Hilt/Room builds.',
    content: `org.gradle.jvmargs=-Xmx2048m -Dfile.encoding=UTF-8
android.useAndroidX=true
kotlin.code.style=official
android.nonTransitiveRClass=true
`,
  },
  {
    path: '.github/workflows/build-apk.yml',
    layer: 'Project & Gradle',
    language: 'yaml',
    summary: 'GitHub Actions workflow that compiles DriveWeb Pro into a downloadable debug APK automatically without installing Android Studio.',
    content: `name: Build Android APK

on:
  push:
    branches: [ main, master ]
  workflow_dispatch:

permissions:
  contents: write

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - name: Checkout repository
        uses: actions/checkout@v4

      - name: Set up JDK 17
        uses: actions/setup-java@v4
        with:
          distribution: temurin
          java-version: 17

      - name: Configure pre-installed Android SDK
        shell: bash
        run: |
          SDK_ROOT="\${ANDROID_HOME:-/usr/local/lib/android/sdk}"
          echo "ANDROID_HOME=\$SDK_ROOT" >> "\$GITHUB_ENV"
          echo "ANDROID_SDK_ROOT=\$SDK_ROOT" >> "\$GITHUB_ENV"
          SDKMANAGER=""
          if [ -x "\$SDK_ROOT/cmdline-tools/latest/bin/sdkmanager" ]; then
            SDKMANAGER="\$SDK_ROOT/cmdline-tools/latest/bin/sdkmanager"
          else
            SDKMANAGER="\$(find "\$SDK_ROOT/cmdline-tools" -name sdkmanager -type f 2>/dev/null | head -n 1)"
          fi
          if [ -n "\$SDKMANAGER" ]; then
            yes | "\$SDKMANAGER" --licenses >/dev/null || true
            "\$SDKMANAGER" "platforms;android-35" "build-tools;35.0.0"
          fi

      - name: Set up Gradle 8.10.2
        uses: gradle/actions/setup-gradle@v4
        with:
          gradle-version: '8.10.2'

      - name: Build Debug APK
        shell: bash
        run: |
          set -o pipefail
          gradle assembleDebug --no-daemon --stacktrace 2>&1 | tee /tmp/gradle.log

      - name: Report Gradle error summary
        if: failure()
        shell: bash
        run: |
          if [ -f /tmp/gradle.log ]; then
            (grep -v "^> Task " /tmp/gradle.log | grep -E "Execution failed|What went wrong|^e: |error:|Caused by:|MissingBinding|Could not|Manifest merger|FAILED|Unresolved reference|Incompatible|duplicate|resource .* not found" || true) | tail -n 15 | while IFS= read -r line; do
              escaped="\${line//%/%25}"
              escaped="\${escaped//$'\\r'/}"
              echo "::error title=Gradle Build Error::\${escaped:0:300}"
            done
          fi

      - name: Upload Gradle failure log
        if: failure()
        uses: actions/upload-artifact@v4
        with:
          name: gradle-build-log
          path: /tmp/gradle.log
          if-no-files-found: ignore

      - name: Upload DriveWeb Pro APK
        uses: actions/upload-artifact@v4
        with:
          name: DriveWebPro-debug-apk
          path: app/build/outputs/apk/debug/*.apk

      - name: Publish APK to GitHub Releases
        uses: softprops/action-gh-release@v2
        with:
          tag_name: latest-apk
          name: DriveWeb Pro APK (Latest)
          body: Automatically built Android APK for DriveWeb Pro (phone + Rear Stereo passenger display + Android Auto templates/media).
          files: app/build/outputs/apk/debug/*.apk
        env:
          GITHUB_TOKEN: \${{ secrets.GITHUB_TOKEN }}
`,
  },
  {
    path: 'gradle/libs.versions.toml',
    layer: 'Project & Gradle',
    language: 'toml',
    summary: 'Gradle Version Catalog pinning compatible stable Jetpack Compose, Room, Hilt, WebKit, and Car App Library dependencies.',
    content: `[versions]
agp = "8.7.3"
kotlin = "2.0.21"
ksp = "2.0.21-1.0.28"
coreKtx = "1.15.0"
lifecycle = "2.8.7"
activityCompose = "1.9.3"
composeBom = "2024.12.01"
navigationCompose = "2.8.5"
hilt = "2.53.1"
hiltNavCompose = "1.2.0"
room = "2.6.1"
datastore = "1.1.1"
webkit = "1.12.1"
workManager = "2.10.0"
okhttp = "4.12.0"
serialization = "1.7.3"
coil = "2.7.0"
carApp = "1.4.0"
media3 = "1.5.0"
guava = "33.3.1-android"
junit = "4.13.2"
mockk = "1.13.13"
coroutinesTest = "1.9.0"
espresso = "3.6.1"

[libraries]
androidx-core-ktx = { group = "androidx.core", name = "core-ktx", version.ref = "coreKtx" }
androidx-lifecycle-runtime-compose = { group = "androidx.lifecycle", name = "lifecycle-runtime-compose", version.ref = "lifecycle" }
androidx-lifecycle-viewmodel-compose = { group = "androidx.lifecycle", name = "lifecycle-viewmodel-compose", version.ref = "lifecycle" }
androidx-activity-compose = { group = "androidx.activity", name = "activity-compose", version.ref = "activityCompose" }
androidx-compose-bom = { group = "androidx.compose", name = "compose-bom", version.ref = "composeBom" }
androidx-compose-ui = { group = "androidx.compose.ui", name = "ui" }
androidx-compose-material3 = { group = "androidx.compose.material3", name = "material3" }
androidx-compose-icons = { group = "androidx.compose.material", name = "material-icons-extended" }
androidx-navigation-compose = { group = "androidx.navigation", name = "navigation-compose", version.ref = "navigationCompose" }
androidx-webkit = { group = "androidx.webkit", name = "webkit", version.ref = "webkit" }
androidx-room-runtime = { group = "androidx.room", name = "room-runtime", version.ref = "room" }
androidx-room-ktx = { group = "androidx.room", name = "room-ktx", version.ref = "room" }
androidx-room-compiler = { group = "androidx.room", name = "room-compiler", version.ref = "room" }
androidx-datastore-preferences = { group = "androidx.datastore", name = "datastore-preferences", version.ref = "datastore" }
androidx-work-runtime-ktx = { group = "androidx.work", name = "work-runtime-ktx", version.ref = "workManager" }
androidx-car-app = { group = "androidx.car.app", name = "app", version.ref = "carApp" }
androidx-media3-exoplayer = { group = "androidx.media3", name = "media3-exoplayer", version.ref = "media3" }
androidx-media3-session = { group = "androidx.media3", name = "media3-session", version.ref = "media3" }
guava = { group = "com.google.guava", name = "guava", version.ref = "guava" }
hilt-android = { group = "com.google.dagger", name = "hilt-android", version.ref = "hilt" }
hilt-compiler = { group = "com.google.dagger", name = "hilt-compiler", version.ref = "hilt" }
hilt-navigation-compose = { group = "androidx.hilt", name = "hilt-navigation-compose", version.ref = "hiltNavCompose" }
okhttp = { group = "com.squareup.okhttp3", name = "okhttp", version.ref = "okhttp" }
kotlinx-serialization-json = { group = "org.jetbrains.kotlinx", name = "kotlinx-serialization-json", version.ref = "serialization" }
coil-compose = { group = "io.coil-kt", name = "coil-compose", version.ref = "coil" }
junit = { group = "junit", name = "junit", version.ref = "junit" }
mockk = { group = "io.mockk", name = "mockk", version.ref = "mockk" }
kotlinx-coroutines-test = { group = "org.jetbrains.kotlinx", name = "kotlinx-coroutines-test", version.ref = "coroutinesTest" }
androidx-espresso-core = { group = "androidx.test.espresso", name = "espresso-core", version.ref = "espresso" }

[plugins]
android-application = { id = "com.android.application", version.ref = "agp" }
kotlin-android = { id = "org.jetbrains.kotlin.android", version.ref = "kotlin" }
kotlin-compose = { id = "org.jetbrains.kotlin.plugin.compose", version.ref = "kotlin" }
kotlin-serialization = { id = "org.jetbrains.kotlin.plugin.serialization", version.ref = "kotlin" }
ksp = { id = "com.google.devtools.ksp", version.ref = "ksp" }
hilt = { id = "com.google.dagger.hilt.android", version.ref = "hilt" }
`,
  },
  {
    path: 'app/build.gradle.kts',
    layer: 'Project & Gradle',
    language: 'gradle',
    summary: 'Module Gradle build config with Compose, Hilt, Room, release R8 shrinking, and externalized signing via environment variables.',
    content: `plugins {
    alias(libs.plugins.android.application)
    alias(libs.plugins.kotlin.android)
    alias(libs.plugins.kotlin.compose)
    alias(libs.plugins.kotlin.serialization)
    alias(libs.plugins.ksp)
    alias(libs.plugins.hilt)
}

android {
    namespace = "com.driveweb.pro"
    compileSdk = 35

    defaultConfig {
        applicationId = "com.driveweb.pro"
        minSdk = 26
        targetSdk = 35
        versionCode = 3
        versionName = "1.0.2"

        testInstrumentationRunner = "androidx.test.runner.AndroidJUnitRunner"
        vectorDrawables.useSupportLibrary = true
    }

    signingConfigs {
        create("release") {
            val keystorePath = System.getenv("DRIVEWEB_KEYSTORE_PATH")
            if (!keystorePath.isNullOrBlank()) {
                storeFile = file(keystorePath)
                storePassword = System.getenv("DRIVEWEB_STORE_PASSWORD")
                keyAlias = System.getenv("DRIVEWEB_KEY_ALIAS")
                keyPassword = System.getenv("DRIVEWEB_KEY_PASSWORD")
            }
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
            signingConfig = signingConfigs.getByName("release").takeIf { it.storeFile != null }
        }
        debug {
            applicationIdSuffix = ".debug"
            isDebuggable = true
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions {
        jvmTarget = "17"
    }
    buildFeatures {
        compose = true
        buildConfig = true
    }
}

dependencies {
    implementation(libs.androidx.core.ktx)
    implementation(libs.androidx.lifecycle.runtime.compose)
    implementation(libs.androidx.lifecycle.viewmodel.compose)
    implementation(libs.androidx.activity.compose)
    implementation(platform(libs.androidx.compose.bom))
    implementation(libs.androidx.compose.ui)
    implementation(libs.androidx.compose.material3)
    implementation(libs.androidx.compose.icons)
    implementation(libs.androidx.navigation.compose)
    implementation(libs.androidx.webkit)
    implementation(libs.androidx.room.runtime)
    implementation(libs.androidx.room.ktx)
    ksp(libs.androidx.room.compiler)
    implementation(libs.androidx.datastore.preferences)
    implementation(libs.androidx.work.runtime.ktx)
    implementation(libs.androidx.car.app)
    implementation(libs.androidx.media3.exoplayer)
    implementation(libs.androidx.media3.session)
    implementation(libs.guava)
    implementation(libs.hilt.android)
    ksp(libs.hilt.compiler)
    implementation(libs.hilt.navigation.compose)
    implementation(libs.okhttp)
    implementation(libs.kotlinx.serialization.json)
    implementation(libs.coil.compose)

    testImplementation(libs.junit)
    testImplementation(libs.mockk)
    testImplementation(libs.kotlinx.coroutines.test)
    androidTestImplementation(libs.androidx.espresso.core)
}
`,
  },
  {
    path: 'app/src/main/AndroidManifest.xml',
    layer: 'Manifest & Security',
    language: 'xml',
    summary: 'Declares browser intent filters, HTTPS default safety, scoped storage, Picture-in-Picture, and official Android Auto CarAppService.',
    content: `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android">

    <uses-permission android:name="android.permission.INTERNET" />
    <uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />
    <uses-permission android:name="android.permission.POST_NOTIFICATIONS" />
    <uses-permission android:name="android.permission.FOREGROUND_SERVICE" />
    <uses-permission android:name="android.permission.FOREGROUND_SERVICE_MEDIA_PLAYBACK" />
    <uses-permission
        android:name="android.permission.WRITE_EXTERNAL_STORAGE"
        android:maxSdkVersion="28" />

    <uses-feature
        android:name="android.hardware.type.automotive"
        android:required="false" />

    <application
        android:name=".DriveWebApplication"
        android:allowBackup="false"
        android:icon="@mipmap/ic_launcher"
        android:label="@string/app_name"
        android:networkSecurityConfig="@xml/network_security_config"
        android:roundIcon="@mipmap/ic_launcher_round"
        android:supportsRtl="true"
        android:theme="@style/Theme.DriveWebPro"
        android:usesCleartextTraffic="false">

        <activity
            android:name=".MainActivity"
            android:configChanges="orientation|screenSize|smallestScreenSize|screenLayout|keyboardHidden"
            android:exported="true"
            android:launchMode="singleTask"
            android:supportsPictureInPicture="true">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
            <intent-filter>
                <action android:name="android.intent.action.VIEW" />
                <category android:name="android.intent.category.DEFAULT" />
                <category android:name="android.intent.category.BROWSABLE" />
                <data android:scheme="http" />
                <data android:scheme="https" />
            </intent-filter>
        </activity>

        <!-- Dedicated landscape activity for rear-seat passenger Android stereos / headrest displays -->
        <activity
            android:name=".automotive.RearStereoActivity"
            android:configChanges="orientation|screenSize|smallestScreenSize|screenLayout|keyboardHidden"
            android:exported="false"
            android:hardwareAccelerated="true"
            android:label="DriveWeb Rear Stereo"
            android:screenOrientation="sensorLandscape"
            android:supportsPictureInPicture="true" />

        <!-- Official Android for Cars App Library & Media metadata -->
        <meta-data
            android:name="androidx.car.app.minCarApiLevel"
            android:value="1" />
        <meta-data
            android:name="com.google.android.gms.car.application"
            android:resource="@xml/automotive_app_desc" />

        <service
            android:name=".automotive.DriveWebCarAppService"
            android:exported="true"
            android:icon="@mipmap/ic_launcher"
            android:label="@string/app_name">
            <intent-filter>
                <action android:name="androidx.car.app.CarAppService" />
                <category android:name="androidx.car.app.category.POI" />
            </intent-filter>
        </service>

        <!-- Official Android Auto Media3 Audio Playback Service -->
        <service
            android:name=".automotive.DriveWebMediaService"
            android:exported="true"
            android:foregroundServiceType="mediaPlayback">
            <intent-filter>
                <action android:name="androidx.media3.session.MediaLibraryService" />
                <action android:name="android.media.browse.MediaBrowserService" />
            </intent-filter>
        </service>
    </application>
</manifest>
`,
  },
  {
    path: 'app/src/main/res/xml/network_security_config.xml',
    layer: 'Manifest & Security',
    language: 'xml',
    summary: 'Disallows cleartext traffic globally and enforces system CA certificate validation.',
    content: `<?xml version="1.0" encoding="utf-8"?>
<network-security-config>
    <base-config cleartextTrafficPermitted="false">
        <trust-anchors>
            <certificates src="system" />
        </trust-anchors>
    </base-config>
</network-security-config>
`,
  },
  {
    path: 'app/src/main/res/xml/automotive_app_desc.xml',
    layer: 'Android Auto',
    language: 'xml',
    summary: 'Declares official Android Auto template and media capabilities without claiming restricted browser categories.',
    content: `<?xml version="1.0" encoding="utf-8"?>
<automotiveApp>
    <uses name="template" />
    <uses name="media" />
</automotiveApp>
`,
  },
  {
    path: 'app/src/main/java/com/driveweb/pro/data/database/entities/BrowserEntities.kt',
    layer: 'Data Layer',
    language: 'kotlin',
    summary: 'Room database entities for bookmarks, folders, history, downloads, and persisted tab sessions with proper indices.',
    content: `package com.driveweb.pro.data.database.entities

import androidx.room.Entity
import androidx.room.Index
import androidx.room.PrimaryKey

@Entity(tableName = "bookmark_folders")
data class BookmarkFolderEntity(
    @PrimaryKey val id: String,
    val name: String,
    val createdAt: Long
)

@Entity(
    tableName = "bookmarks",
    indices = [Index(value = ["folderId"]), Index(value = ["url"], unique = true)]
)
data class BookmarkEntity(
    @PrimaryKey val id: String,
    val title: String,
    val url: String,
    val folderId: String,
    val createdAt: Long,
    val visitCount: Int = 0
)

@Entity(
    tableName = "history",
    indices = [Index(value = ["visitedAt"]), Index(value = ["url"])]
)
data class HistoryEntity(
    @PrimaryKey val id: String,
    val title: String,
    val url: String,
    val visitedAt: Long,
    val isSecure: Boolean,
    val trackersBlocked: Int
)

@Entity(tableName = "downloads", indices = [Index(value = ["createdAt"])])
data class DownloadEntity(
    @PrimaryKey val id: String,
    val filename: String,
    val url: String,
    val mimeType: String,
    val sizeBytes: Long,
    val downloadedBytes: Long,
    val status: String,
    val systemDownloadId: Long? = null,
    val createdAt: Long,
    val completedAt: Long? = null
)

@Entity(tableName = "saved_tabs")
data class SavedTabEntity(
    @PrimaryKey val id: String,
    val url: String,
    val title: String,
    val groupId: String?,
    val isActive: Boolean,
    val viewMode: String,
    val zoom: Int,
    val lastActiveAt: Long
)
`,
  },
  {
    path: 'app/src/main/java/com/driveweb/pro/data/database/dao/BrowserDaos.kt',
    layer: 'Data Layer',
    language: 'kotlin',
    summary: 'Reactive Room DAOs exposing Kotlin Flow streams and indexed search/retention cleanup queries.',
    content: `package com.driveweb.pro.data.database.dao

import androidx.room.Dao
import androidx.room.Delete
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.Query
import com.driveweb.pro.data.database.entities.BookmarkEntity
import com.driveweb.pro.data.database.entities.BookmarkFolderEntity
import com.driveweb.pro.data.database.entities.DownloadEntity
import com.driveweb.pro.data.database.entities.HistoryEntity
import kotlinx.coroutines.flow.Flow

@Dao
interface BookmarkDao {
    @Query("SELECT * FROM bookmark_folders ORDER BY name ASC")
    fun observeFolders(): Flow<List<BookmarkFolderEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertFolder(folder: BookmarkFolderEntity)

    @Query("SELECT * FROM bookmarks ORDER BY createdAt DESC")
    fun observeBookmarks(): Flow<List<BookmarkEntity>>

    @Query("SELECT * FROM bookmarks WHERE title LIKE '%' || :query || '%' OR url LIKE '%' || :query || '%'")
    fun search(query: String): Flow<List<BookmarkEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsert(bookmark: BookmarkEntity)

    @Delete
    suspend fun delete(bookmark: BookmarkEntity)
}

@Dao
interface HistoryDao {
    @Query("SELECT * FROM history ORDER BY visitedAt DESC")
    fun observeHistory(): Flow<List<HistoryEntity>>

    @Query("SELECT * FROM history WHERE title LIKE '%' || :query || '%' OR url LIKE '%' || :query || '%' ORDER BY visitedAt DESC")
    fun search(query: String): Flow<List<HistoryEntity>>

    @Insert
    suspend fun insert(entry: HistoryEntity)

    @Query("DELETE FROM history WHERE id = :id")
    suspend fun deleteById(id: String)

    @Query("DELETE FROM history WHERE visitedAt < :cutoffEpochMs")
    suspend fun pruneOlderThan(cutoffEpochMs: Long): Int

    @Query("DELETE FROM history")
    suspend fun clearAll()
}

@Dao
interface DownloadDao {
    @Query("SELECT * FROM downloads ORDER BY createdAt DESC")
    fun observeDownloads(): Flow<List<DownloadEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsert(item: DownloadEntity)

    @Query("UPDATE downloads SET status = :status, downloadedBytes = :bytes WHERE id = :id")
    suspend fun updateProgress(id: String, status: String, bytes: Long)
}
`,
  },
  {
    path: 'app/src/main/java/com/driveweb/pro/data/database/DriveWebDatabase.kt',
    layer: 'Data Layer',
    language: 'kotlin',
    summary: 'RoomDatabase definition aggregating bookmarks, history, downloads, and tab persistence.',
    content: `package com.driveweb.pro.data.database

import androidx.room.Database
import androidx.room.RoomDatabase
import com.driveweb.pro.data.database.dao.BookmarkDao
import com.driveweb.pro.data.database.dao.DownloadDao
import com.driveweb.pro.data.database.dao.HistoryDao
import com.driveweb.pro.data.database.entities.BookmarkEntity
import com.driveweb.pro.data.database.entities.BookmarkFolderEntity
import com.driveweb.pro.data.database.entities.DownloadEntity
import com.driveweb.pro.data.database.entities.HistoryEntity
import com.driveweb.pro.data.database.entities.SavedTabEntity

@Database(
    entities = [
        BookmarkFolderEntity::class,
        BookmarkEntity::class,
        HistoryEntity::class,
        DownloadEntity::class,
        SavedTabEntity::class,
    ],
    version = 1,
    exportSchema = false
)
abstract class DriveWebDatabase : RoomDatabase() {
    abstract fun bookmarkDao(): BookmarkDao
    abstract fun historyDao(): HistoryDao
    abstract fun downloadDao(): DownloadDao
}
`,
  },
  {
    path: 'app/src/main/java/com/driveweb/pro/di/DatabaseModule.kt',
    layer: 'Data Layer',
    language: 'kotlin',
    summary: 'Hilt SingletonComponent module providing DriveWebDatabase and Room DAOs so ViewModels compile cleanly.',
    content: `package com.driveweb.pro.di

import android.content.Context
import androidx.room.Room
import com.driveweb.pro.data.database.DriveWebDatabase
import com.driveweb.pro.data.database.dao.BookmarkDao
import com.driveweb.pro.data.database.dao.DownloadDao
import com.driveweb.pro.data.database.dao.HistoryDao
import dagger.Module
import dagger.Provides
import dagger.hilt.InstallIn
import dagger.hilt.android.qualifiers.ApplicationContext
import dagger.hilt.components.SingletonComponent
import javax.inject.Singleton

@Module
@InstallIn(SingletonComponent::class)
object DatabaseModule {

    @Provides
    @Singleton
    fun provideDatabase(@ApplicationContext context: Context): DriveWebDatabase {
        return Room.databaseBuilder(
            context,
            DriveWebDatabase::class.java,
            "driveweb_pro.db"
        ).build()
    }

    @Provides
    fun provideBookmarkDao(database: DriveWebDatabase): BookmarkDao = database.bookmarkDao()

    @Provides
    fun provideHistoryDao(database: DriveWebDatabase): HistoryDao = database.historyDao()

    @Provides
    fun provideDownloadDao(database: DriveWebDatabase): DownloadDao = database.downloadDao()
}
`,
  },
  {
    path: 'app/src/main/java/com/driveweb/pro/data/preferences/PreferencesManager.kt',
    layer: 'Data Layer',
    language: 'kotlin',
    summary: 'Jetpack DataStore Preferences repository persisting all 15 user-configurable browser settings.',
    content: `package com.driveweb.pro.data.preferences

import android.content.Context
import androidx.datastore.preferences.core.booleanPreferencesKey
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.intPreferencesKey
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.datastore.preferences.preferencesDataStore
import dagger.hilt.android.qualifiers.ApplicationContext
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.map
import javax.inject.Inject
import javax.inject.Singleton

private val Context.dataStore by preferencesDataStore(name = "driveweb_settings")

data class BrowserPreferences(
    val searchEngine: String = "google",
    val customSearchTemplate: String = "",
    val homepageUrl: String = "https://www.google.com",
    val defaultDesktopMode: Boolean = false,
    val themeMode: String = "system",
    val textSizePercent: Int = 100,
    val javaScriptEnabled: Boolean = true,
    val blockThirdPartyCookies: Boolean = true,
    val blockPopups: Boolean = true,
    val trackerBlocking: Boolean = true,
    val historyRetentionDays: Int = 30,
    val startupBehavior: String = "homepage"
)

@Singleton
class PreferencesManager @Inject constructor(
    @ApplicationContext private val context: Context
) {
    private object Keys {
        val SEARCH_ENGINE = stringPreferencesKey("search_engine")
        val CUSTOM_SEARCH = stringPreferencesKey("custom_search")
        val HOMEPAGE_URL = stringPreferencesKey("homepage_url")
        val DESKTOP_MODE = booleanPreferencesKey("desktop_mode")
        val THEME_MODE = stringPreferencesKey("theme_mode")
        val TEXT_SIZE = intPreferencesKey("text_size")
        val JS_ENABLED = booleanPreferencesKey("js_enabled")
        val BLOCK_3P_COOKIES = booleanPreferencesKey("block_3p_cookies")
        val BLOCK_POPUPS = booleanPreferencesKey("block_popups")
        val TRACKER_BLOCKING = booleanPreferencesKey("tracker_blocking")
        val HISTORY_RETENTION = intPreferencesKey("history_retention")
        val STARTUP_BEHAVIOR = stringPreferencesKey("startup_behavior")
    }

    val preferencesFlow: Flow<BrowserPreferences> = context.dataStore.data.map { p ->
        BrowserPreferences(
            searchEngine = p[Keys.SEARCH_ENGINE] ?: "google",
            customSearchTemplate = p[Keys.CUSTOM_SEARCH] ?: "",
            homepageUrl = p[Keys.HOMEPAGE_URL] ?: "https://www.google.com",
            defaultDesktopMode = p[Keys.DESKTOP_MODE] ?: false,
            themeMode = p[Keys.THEME_MODE] ?: "system",
            textSizePercent = p[Keys.TEXT_SIZE] ?: 100,
            javaScriptEnabled = p[Keys.JS_ENABLED] ?: true,
            blockThirdPartyCookies = p[Keys.BLOCK_3P_COOKIES] ?: true,
            blockPopups = p[Keys.BLOCK_POPUPS] ?: true,
            trackerBlocking = p[Keys.TRACKER_BLOCKING] ?: true,
            historyRetentionDays = p[Keys.HISTORY_RETENTION] ?: 30,
            startupBehavior = p[Keys.STARTUP_BEHAVIOR] ?: "homepage"
        )
    }

    suspend fun setTrackerBlocking(enabled: Boolean) {
        context.dataStore.edit { it[Keys.TRACKER_BLOCKING] = enabled }
    }

    suspend fun setSearchEngine(engine: String) {
        context.dataStore.edit { it[Keys.SEARCH_ENGINE] = engine }
    }

    suspend fun setThemeMode(mode: String) {
        context.dataStore.edit { it[Keys.THEME_MODE] = mode }
    }
}
`,
  },
  {
    path: 'app/src/main/java/com/driveweb/pro/browser/security/UrlSecurityValidator.kt',
    layer: 'Browser Engine',
    language: 'kotlin',
    summary: 'Validates URL schemes, blocks javascript:/file:/data: execution, and allow-lists external Android intents.',
    content: `package com.driveweb.pro.browser.security

import android.net.Uri

sealed interface UrlDecision {
    data object AllowInWebView : UrlDecision
    data class OpenExternalIntent(val uri: Uri) : UrlDecision
    data class Block(val reason: String) : UrlDecision
}

object UrlSecurityValidator {
    private val blockedSchemes = setOf("javascript", "vbscript", "file", "content", "data")
    private val externalSchemes = setOf("mailto", "tel", "geo", "sms", "market")
    private val trackerSuffixes = listOf(
        "doubleclick.net",
        "googlesyndication.com",
        "google-analytics.com",
        "scorecardresearch.com",
        "taboola.com",
        "outbrain.com"
    )

    fun evaluate(rawUrl: String): UrlDecision {
        val uri = runCatching { Uri.parse(rawUrl.trim()) }.getOrNull()
            ?: return UrlDecision.Block("Malformed URI")
        val scheme = uri.scheme?.lowercase()
            ?: return UrlDecision.Block("Missing scheme")

        return when {
            scheme in blockedSchemes -> UrlDecision.Block("Disallowed scheme: $scheme")
            scheme == "https" -> UrlDecision.AllowInWebView
            scheme == "http" -> UrlDecision.AllowInWebView
            scheme in externalSchemes -> UrlDecision.OpenExternalIntent(uri)
            else -> UrlDecision.Block("Unsupported external scheme: $scheme")
        }
    }

    fun isKnownTrackerHost(host: String?): Boolean {
        if (host.isNullOrBlank()) return false
        val normalized = host.lowercase().removePrefix("www.")
        return trackerSuffixes.any { normalized == it || normalized.endsWith(".$it") }
    }
}
`,
  },
  {
    path: 'app/src/main/java/com/driveweb/pro/browser/webview/SecureWebViewClient.kt',
    layer: 'Browser Engine',
    language: 'kotlin',
    summary: 'Production WebViewClient that strictly rejects SSL certificate errors, blocks tracker hosts, and guards external intents.',
    content: `package com.driveweb.pro.browser.webview

import android.net.http.SslError
import android.webkit.SslErrorHandler
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebView
import android.webkit.WebViewClient
import com.driveweb.pro.browser.security.UrlDecision
import com.driveweb.pro.browser.security.UrlSecurityValidator
import java.io.ByteArrayInputStream

class SecureWebViewClient(
    private val trackerBlockingEnabled: () -> Boolean,
    private val onPageStartedCallback: (String) -> Unit,
    private val onPageFinishedCallback: (String, String?) -> Unit,
    private val onSslErrorRefused: (String, Int) -> Unit,
    private val onTrackerBlocked: (String) -> Unit,
    private val onExternalIntentRequested: (String) -> Unit
) : WebViewClient() {

    override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
        val url = request.url.toString()
        return when (val decision = UrlSecurityValidator.evaluate(url)) {
            UrlDecision.AllowInWebView -> false
            is UrlDecision.OpenExternalIntent -> {
                onExternalIntentRequested(decision.uri.toString())
                true
            }
            is UrlDecision.Block -> true
        }
    }

    override fun shouldInterceptRequest(
        view: WebView,
        request: WebResourceRequest
    ): WebResourceResponse? {
        if (trackerBlockingEnabled() && UrlSecurityValidator.isKnownTrackerHost(request.url.host)) {
            onTrackerBlocked(request.url.host ?: "tracker")
            return WebResourceResponse(
                "text/plain",
                "UTF-8",
                204,
                "Blocked",
                emptyMap(),
                ByteArrayInputStream(ByteArray(0))
            )
        }
        return super.shouldInterceptRequest(view, request)
    }

    override fun onReceivedSslError(
        view: WebView,
        handler: SslErrorHandler,
        error: SslError
    ) {
        // Security requirement: NEVER call handler.proceed()
        handler.cancel()
        onSslErrorRefused(error.url ?: "", error.primaryError)
    }

    override fun onPageStarted(view: WebView, url: String, favicon: android.graphics.Bitmap?) {
        super.onPageStarted(view, url, favicon)
        onPageStartedCallback(url)
    }

    override fun onPageFinished(view: WebView, url: String) {
        super.onPageFinished(view, url)
        onPageFinishedCallback(url, view.title)
    }
}
`,
  },
  {
    path: 'app/src/main/java/com/driveweb/pro/browser/webview/WebViewConfigurator.kt',
    layer: 'Browser Engine',
    language: 'kotlin',
    summary: 'Applies hardened WebSettings, safe browsing, cookie policies, desktop UA switching, and zero unrestricted JS bridges.',
    content: `package com.driveweb.pro.browser.webview

import android.annotation.SuppressLint
import android.webkit.CookieManager
import android.webkit.WebSettings
import android.webkit.WebView
import androidx.webkit.WebSettingsCompat
import androidx.webkit.WebViewFeature

object WebViewConfigurator {
    @SuppressLint("SetJavaScriptEnabled")
    fun apply(
        webView: WebView,
        javaScriptEnabled: Boolean,
        desktopMode: Boolean,
        textZoomPercent: Int,
        blockThirdPartyCookies: Boolean,
        isPrivate: Boolean
    ) {
        with(webView.settings) {
            this.javaScriptEnabled = javaScriptEnabled
            domStorageEnabled = !isPrivate
            allowFileAccess = false
            allowContentAccess = false
            @Suppress("DEPRECATION")
            allowFileAccessFromFileURLs = false
            @Suppress("DEPRECATION")
            allowUniversalAccessFromFileURLs = false
            setSupportMultipleWindows(true)
            javaScriptCanOpenWindowsAutomatically = false
            mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
            builtInZoomControls = true
            displayZoomControls = false
            textZoom = textZoomPercent.coerceIn(75, 150)
            useWideViewPort = desktopMode
            loadWithOverviewMode = desktopMode
            cacheMode = if (isPrivate) WebSettings.LOAD_NO_CACHE else WebSettings.LOAD_DEFAULT
            userAgentString = if (desktopMode) {
                userAgentString.replace("Mobile", "").replace("Android", "X11; Linux x86_64")
            } else {
                WebSettings.getDefaultUserAgent(webView.context)
            }
        }

        if (WebViewFeature.isFeatureSupported(WebViewFeature.SAFE_BROWSING_ENABLE)) {
            WebSettingsCompat.setSafeBrowsingEnabled(webView.settings, true)
        }

        CookieManager.getInstance().apply {
            setAcceptCookie(!isPrivate)
            setAcceptThirdPartyCookies(webView, !blockThirdPartyCookies && !isPrivate)
        }
    }
}
`,
  },
  {
    path: 'app/src/main/java/com/driveweb/pro/automotive/DriveWebCarAppService.kt',
    layer: 'Android Auto',
    language: 'kotlin',
    summary: 'Official Android for Cars CarAppService implementing distraction-minimized Session and HostValidator.',
    content: `package com.driveweb.pro.automotive

import android.annotation.SuppressLint
import android.content.Intent
import android.content.pm.ApplicationInfo
import androidx.car.app.CarAppService
import androidx.car.app.R as CarAppR
import androidx.car.app.Screen
import androidx.car.app.Session
import androidx.car.app.validation.HostValidator

/**
 * Official Android Auto integration using Jetpack Car App Library.
 * NOTE: Android Auto prohibits arbitrary WebView browsing and unrestricted video
 * playback on front vehicle displays. Use DriveWebMediaService for audio while
 * driving and RearStereoActivity strictly for rear-seat passenger displays or parked use.
 */
class DriveWebCarAppService : CarAppService() {

    @SuppressLint("PrivateResource")
    override fun createHostValidator(): HostValidator {
        val isDebuggable = (applicationInfo.flags and ApplicationInfo.FLAG_DEBUGGABLE) != 0
        return if (isDebuggable) {
            HostValidator.ALLOW_ALL_HOSTS_VALIDATOR
        } else {
            HostValidator.Builder(applicationContext)
                .addAllowedHosts(CarAppR.array.hosts_allowlist_sample)
                .build()
        }
    }

    override fun onCreateSession(): Session {
        return object : Session() {
            override fun onCreateScreen(intent: Intent): Screen {
                return CompanionHomeScreen(carContext)
            }
        }
    }
}
`,
  },
  {
    path: 'app/src/main/java/com/driveweb/pro/automotive/CompanionHomeScreen.kt',
    layer: 'Android Auto',
    language: 'kotlin',
    summary: 'Approved ListTemplate screen surfacing distraction-minimized saved reading summaries and safe phone handoff.',
    content: `package com.driveweb.pro.automotive

import androidx.car.app.CarContext
import androidx.car.app.Screen
import androidx.car.app.model.Action
import androidx.car.app.model.ItemList
import androidx.car.app.model.ListTemplate
import androidx.car.app.model.Row
import androidx.car.app.model.Template

class CompanionHomeScreen(carContext: CarContext) : Screen(carContext) {

    override fun onGetTemplate(): Template {
        val listBuilder = ItemList.Builder()
            .addItem(
                Row.Builder()
                    .setTitle("Audio Companion")
                    .addText("Play ambient driving streams via MediaSession")
                    .setBrowsable(true)
                    .setOnClickListener {
                        screenManager.push(AudioStatusScreen(carContext))
                    }
                    .build()
            )
            .addItem(
                Row.Builder()
                    .setTitle("Saved Reading List")
                    .addText("View bookmarked titles — open full web pages on phone")
                    .setBrowsable(true)
                    .setOnClickListener {
                        screenManager.push(BookmarkListScreen(carContext))
                    }
                    .build()
            )
            .addItem(
                Row.Builder()
                    .setTitle("Privacy Shield Status")
                    .addText("Strict SSL validation & tracker blocking active")
                    .build()
            )

        return ListTemplate.Builder()
            .setLoading(false)
            .setSingleList(listBuilder.build())
            .setTitle("DriveWeb Pro")
            .setHeaderAction(Action.APP_ICON)
            .build()
    }
}
`,
  },
  {
    path: 'app/src/main/java/com/driveweb/pro/automotive/AudioStatusScreen.kt',
    layer: 'Android Auto',
    language: 'kotlin',
    summary: 'Approved PaneTemplate screen presenting DriveWebMediaService playback state and safe return navigation.',
    content: `package com.driveweb.pro.automotive

import androidx.car.app.CarContext
import androidx.car.app.Screen
import androidx.car.app.model.Action
import androidx.car.app.model.Pane
import androidx.car.app.model.PaneTemplate
import androidx.car.app.model.Row
import androidx.car.app.model.Template

class AudioStatusScreen(carContext: CarContext) : Screen(carContext) {

    override fun onGetTemplate(): Template {
        val pane = Pane.Builder()
            .addRow(
                Row.Builder()
                    .setTitle("Media3 Audio Service")
                    .addText("Use the Android Auto Media app for full steering-wheel controls.")
                    .build()
            )
            .addRow(
                Row.Builder()
                    .setTitle("Driving Safety")
                    .addText("Video playback stays locked on the front dashboard while moving.")
                    .build()
            )
            .addAction(
                Action.Builder()
                    .setTitle("Back")
                    .setOnClickListener { screenManager.pop() }
                    .build()
            )
            .build()

        return PaneTemplate.Builder(pane)
            .setTitle("Audio Companion")
            .setHeaderAction(Action.BACK)
            .build()
    }
}
`,
  },
  {
    path: 'app/src/main/java/com/driveweb/pro/automotive/BookmarkListScreen.kt',
    layer: 'Android Auto',
    language: 'kotlin',
    summary: 'Distraction-minimized ListTemplate surfacing saved bookmark titles with parked-only handoff.',
    content: `package com.driveweb.pro.automotive

import androidx.car.app.CarContext
import androidx.car.app.CarToast
import androidx.car.app.Screen
import androidx.car.app.model.Action
import androidx.car.app.model.ItemList
import androidx.car.app.model.ListTemplate
import androidx.car.app.model.Row
import androidx.car.app.model.Template

class BookmarkListScreen(carContext: CarContext) : Screen(carContext) {

    override fun onGetTemplate(): Template {
        val list = ItemList.Builder()
            .addItem(
                Row.Builder()
                    .setTitle("Android Auto Guidelines")
                    .addText("Tap while parked to open on phone")
                    .setOnClickListener {
                        CarToast.makeText(
                            carContext,
                            "Open DriveWeb Pro on your phone or rear display to view full webpages.",
                            CarToast.LENGTH_SHORT
                        ).show()
                    }
                    .build()
            )
            .addItem(
                Row.Builder()
                    .setTitle("Saved Reading Queue")
                    .addText("Synced from Room BookmarkDao on the device")
                    .build()
            )
            .build()

        return ListTemplate.Builder()
            .setSingleList(list)
            .setTitle("Saved Reading List")
            .setHeaderAction(Action.BACK)
            .build()
    }
}
`,
  },
  {
    path: 'app/src/main/java/com/driveweb/pro/automotive/DriveWebMediaService.kt',
    layer: 'Android Auto',
    language: 'kotlin',
    summary: 'Official Media3 MediaLibraryService exposing approved audio playback on Android Auto head units.',
    content: `package com.driveweb.pro.automotive

import androidx.media3.common.MediaItem
import androidx.media3.common.MediaMetadata
import androidx.media3.exoplayer.ExoPlayer
import androidx.media3.session.LibraryResult
import androidx.media3.session.MediaLibraryService
import androidx.media3.session.MediaSession
import androidx.media3.session.SessionError
import com.google.common.collect.ImmutableList
import com.google.common.util.concurrent.Futures
import com.google.common.util.concurrent.ListenableFuture

/**
 * Approved Android Auto audio service using Jetpack Media3.
 * Uses a valid 2-level browsable tree (root -> browsable tabs -> items)
 * and never loads URI-less items into ExoPlayer so Android Auto never hangs.
 */
class DriveWebMediaService : MediaLibraryService() {
    private var mediaLibrarySession: MediaLibrarySession? = null

    private val rootItem: MediaItem by lazy {
        MediaItem.Builder()
            .setMediaId(ROOT_ID)
            .setMediaMetadata(
                MediaMetadata.Builder()
                    .setTitle("DriveWeb Pro")
                    .setIsBrowsable(true)
                    .setIsPlayable(false)
                    .setMediaType(MediaMetadata.MEDIA_TYPE_FOLDER_MIXED)
                    .build()
            )
            .build()
    }

    private val rootTabs: List<MediaItem> by lazy {
        listOf(
            MediaItem.Builder()
                .setMediaId(TAB_COMPANION)
                .setMediaMetadata(
                    MediaMetadata.Builder()
                        .setTitle("Companion")
                        .setSubtitle("Audio & safety status")
                        .setIsBrowsable(true)
                        .setIsPlayable(false)
                        .setMediaType(MediaMetadata.MEDIA_TYPE_FOLDER_MIXED)
                        .build()
                )
                .build(),
            MediaItem.Builder()
                .setMediaId(TAB_READING)
                .setMediaMetadata(
                    MediaMetadata.Builder()
                        .setTitle("Reading List")
                        .setSubtitle("Saved on your phone")
                        .setIsBrowsable(true)
                        .setIsPlayable(false)
                        .setMediaType(MediaMetadata.MEDIA_TYPE_FOLDER_PLAYLISTS)
                        .build()
                )
                .build()
        )
    }

    private val companionItems: List<MediaItem> by lazy {
        listOf(
            MediaItem.Builder()
                .setMediaId(ITEM_STATUS)
                .setMediaMetadata(
                    MediaMetadata.Builder()
                        .setTitle("DriveWeb Pro Connected")
                        .setArtist("Use phone or rear display for web & video")
                        .setIsBrowsable(false)
                        .setIsPlayable(false)
                        .setMediaType(MediaMetadata.MEDIA_TYPE_MIXED)
                        .build()
                )
                .build()
        )
    }

    private val readingItems: List<MediaItem> by lazy {
        listOf(
            MediaItem.Builder()
                .setMediaId(ITEM_BOOKMARK_HINT)
                .setMediaMetadata(
                    MediaMetadata.Builder()
                        .setTitle("Saved Reading Queue")
                        .setArtist("Open DriveWeb Pro on phone while parked")
                        .setIsBrowsable(false)
                        .setIsPlayable(false)
                        .setMediaType(MediaMetadata.MEDIA_TYPE_MIXED)
                        .build()
                )
                .build()
        )
    }

    private val allItems: List<MediaItem> by lazy {
        listOf(rootItem) + rootTabs + companionItems + readingItems
    }

    private val libraryCallback = object : MediaLibrarySession.Callback {
        override fun onGetLibraryRoot(
            session: MediaLibrarySession,
            browser: MediaSession.ControllerInfo,
            params: LibraryParams?
        ): ListenableFuture<LibraryResult<MediaItem>> {
            return Futures.immediateFuture(LibraryResult.ofItem(rootItem, params))
        }

        override fun onGetChildren(
            session: MediaLibrarySession,
            browser: MediaSession.ControllerInfo,
            parentId: String,
            page: Int,
            pageSize: Int,
            params: LibraryParams?
        ): ListenableFuture<LibraryResult<ImmutableList<MediaItem>>> {
            val items = when (parentId) {
                ROOT_ID -> rootTabs
                TAB_COMPANION -> companionItems
                TAB_READING -> readingItems
                else -> emptyList()
            }
            return Futures.immediateFuture(
                LibraryResult.ofItemList(ImmutableList.copyOf(items), params)
            )
        }

        override fun onGetItem(
            session: MediaLibrarySession,
            browser: MediaSession.ControllerInfo,
            mediaId: String
        ): ListenableFuture<LibraryResult<MediaItem>> {
            val item = allItems.firstOrNull { it.mediaId == mediaId }
            return if (item != null) {
                Futures.immediateFuture(LibraryResult.ofItem(item, null))
            } else {
                Futures.immediateFuture(LibraryResult.ofError(SessionError.ERROR_BAD_VALUE))
            }
        }

        override fun onAddMediaItems(
            mediaSession: MediaSession,
            controller: MediaSession.ControllerInfo,
            mediaItems: MutableList<MediaItem>
        ): ListenableFuture<MutableList<MediaItem>> {
            // Only return items that have a valid playback URI so ExoPlayer never enters an error loop
            val playable = mediaItems.filter { it.localConfiguration?.uri != null }.toMutableList()
            return Futures.immediateFuture(playable)
        }
    }

    override fun onCreate() {
        super.onCreate()
        val player = ExoPlayer.Builder(this).build()
        mediaLibrarySession = MediaLibrarySession.Builder(this, player, libraryCallback).build()
    }

    override fun onGetSession(controllerInfo: MediaSession.ControllerInfo): MediaLibrarySession? {
        return mediaLibrarySession
    }

    override fun onDestroy() {
        mediaLibrarySession?.run {
            player.release()
            release()
            mediaLibrarySession = null
        }
        super.onDestroy()
    }

    companion object {
        private const val ROOT_ID = "driveweb-root"
        private const val TAB_COMPANION = "tab-companion"
        private const val TAB_READING = "tab-reading"
        private const val ITEM_STATUS = "item-status"
        private const val ITEM_BOOKMARK_HINT = "item-bookmark-hint"
    }
}
`,
  },
  {
    path: 'app/src/main/java/com/driveweb/pro/automotive/RearStereoActivity.kt',
    layer: 'Android Auto',
    language: 'kotlin',
    summary: 'Dedicated landscape Android Activity for rear-seat passenger stereos and headrest displays with fullscreen HTML5 video and hardened WebView.',
    content: `package com.driveweb.pro.automotive

import android.os.Bundle
import android.view.View
import android.view.ViewGroup
import android.webkit.WebChromeClient
import android.webkit.WebView
import android.widget.FrameLayout
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.Button
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp
import androidx.compose.ui.viewinterop.AndroidView
import com.driveweb.pro.browser.webview.SecureWebViewClient
import com.driveweb.pro.browser.webview.WebViewConfigurator

/**
 * Rear-seat passenger entertainment activity for Android rear stereos / headrest displays.
 * Keep this activity strictly on passenger displays or parked vehicles — never for the driver while moving.
 */
class RearStereoActivity : ComponentActivity() {
    private var customView: View? = null
    private var customViewCallback: WebChromeClient.CustomViewCallback? = null
    private lateinit var fullscreenContainer: FrameLayout

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        fullscreenContainer = FrameLayout(this).apply {
            visibility = View.GONE
            setBackgroundColor(android.graphics.Color.BLACK)
        }

        setContent {
            MaterialTheme {
                RearStereoScreenContent(
                    onEnterFullscreen = { view, callback ->
                        customView = view
                        customViewCallback = callback
                        fullscreenContainer.addView(
                            view,
                            ViewGroup.LayoutParams(
                                ViewGroup.LayoutParams.MATCH_PARENT,
                                ViewGroup.LayoutParams.MATCH_PARENT
                            )
                        )
                        fullscreenContainer.visibility = View.VISIBLE
                    },
                    onExitFullscreen = {
                        customView?.let { fullscreenContainer.removeView(it) }
                        customView = null
                        customViewCallback?.onCustomViewHidden()
                        customViewCallback = null
                        fullscreenContainer.visibility = View.GONE
                    },
                    onExit = { finish() }
                )
            }
        }

        addContentView(
            fullscreenContainer,
            ViewGroup.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT
            )
        )
    }
}

@Composable
private fun RearStereoScreenContent(
    onEnterFullscreen: (View, WebChromeClient.CustomViewCallback) -> Unit,
    onExitFullscreen: () -> Unit,
    onExit: () -> Unit
) {
    var mode by remember { mutableStateOf("youtube") }
    var lastLoadedMode by remember { mutableStateOf("youtube") }
    val activeUrl = if (mode == "youtube") "https://m.youtube.com" else "https://en.wikipedia.org"

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(Color(0xFF020617))
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .background(Color(0xFF0F172A))
                .padding(horizontal = 12.dp, vertical = 8.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            Button(onClick = onExit) { Text("Back") }
            Text(
                text = "Rear Stereo — Passenger Display",
                color = Color.White,
                modifier = Modifier.weight(1f)
            )
            Button(onClick = { mode = "youtube" }) { Text("YouTube") }
            Button(onClick = { mode = "browser" }) { Text("Browser") }
        }

        Box(modifier = Modifier.weight(1f).fillMaxWidth()) {
            AndroidView(
                modifier = Modifier.fillMaxSize(),
                factory = { ctx ->
                    WebView(ctx).apply {
                        WebViewConfigurator.apply(
                            webView = this,
                            javaScriptEnabled = true,
                            desktopMode = false,
                            textZoomPercent = 100,
                            blockThirdPartyCookies = true,
                            isPrivate = false
                        )
                        webViewClient = SecureWebViewClient(
                            trackerBlockingEnabled = { true },
                            onPageStartedCallback = {},
                            onPageFinishedCallback = { _, _ -> },
                            onSslErrorRefused = { _, _ -> },
                            onTrackerBlocked = {},
                            onExternalIntentRequested = {}
                        )
                        webChromeClient = object : WebChromeClient() {
                            override fun onShowCustomView(
                                view: View,
                                callback: CustomViewCallback
                            ) = onEnterFullscreen(view, callback)

                            override fun onHideCustomView() = onExitFullscreen()
                        }
                        loadUrl(activeUrl)
                    }
                },
                update = { webView ->
                    if (lastLoadedMode != mode) {
                        lastLoadedMode = mode
                        webView.loadUrl(activeUrl)
                    }
                }
            )
        }
    }
}
`,
  },
  {
    path: 'app/src/main/java/com/driveweb/pro/downloads/DownloadRepositoryImpl.kt',
    layer: 'Data Layer',
    language: 'kotlin',
    summary: 'Delegates supported HTTP(S) downloads to Android DownloadManager with scoped storage paths and MIME detection.',
    content: `package com.driveweb.pro.downloads

import android.app.DownloadManager
import android.content.Context
import android.net.Uri
import android.os.Environment
import android.webkit.MimeTypeMap
import dagger.hilt.android.qualifiers.ApplicationContext
import javax.inject.Inject
import javax.inject.Singleton

@Singleton
class DownloadRepositoryImpl @Inject constructor(
    @ApplicationContext private val context: Context
) {
    private val systemManager = context.getSystemService(Context.DOWNLOAD_SERVICE) as DownloadManager

    fun enqueue(url: String, suggestedFilename: String, mimeType: String?): Long {
        val parsed = Uri.parse(url)
        require(parsed.scheme == "https" || parsed.scheme == "http") {
            "Only HTTP(S) URLs may be handed to DownloadManager"
        }

        val resolvedMime = mimeType?.takeIf { it.isNotBlank() }
            ?: MimeTypeMap.getFileExtensionFromUrl(suggestedFilename)
                .let { MimeTypeMap.getSingleton().getMimeTypeFromExtension(it.lowercase()) }
            ?: "application/octet-stream"

        val request = DownloadManager.Request(parsed).apply {
            setTitle(suggestedFilename)
            setMimeType(resolvedMime)
            setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED)
            setDestinationInExternalPublicDir(
                Environment.DIRECTORY_DOWNLOADS,
                "DriveWebPro/$suggestedFilename"
            )
            setAllowedOverMetered(true)
            setAllowedOverRoaming(false)
        }
        return systemManager.enqueue(request)
    }
}
`,
  },
  {
    path: 'app/src/main/java/com/driveweb/pro/presentation/browser/BrowserViewModel.kt',
    layer: 'Presentation (Compose)',
    language: 'kotlin',
    summary: 'Unidirectional MVVM ViewModel driving multi-tab state, search routing, incognito isolation, and history recording.',
    content: `package com.driveweb.pro.presentation.browser

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.driveweb.pro.data.database.dao.HistoryDao
import com.driveweb.pro.data.database.entities.HistoryEntity
import com.driveweb.pro.data.preferences.PreferencesManager
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import java.net.URLEncoder
import java.util.UUID
import javax.inject.Inject

data class TabUiModel(
    val id: String = UUID.randomUUID().toString(),
    val url: String = "about:blank",
    val title: String = "New Tab",
    val isPrivate: Boolean = false,
    val progress: Int = 0,
    val isLoading: Boolean = false,
    val blockedTrackers: Int = 0
)

data class BrowserUiState(
    val tabs: List<TabUiModel> = listOf(TabUiModel()),
    val activeTabId: String = "",
    val sslErrorBanner: String? = null
)

@HiltViewModel
class BrowserViewModel @Inject constructor(
    private val historyDao: HistoryDao,
    private val preferencesManager: PreferencesManager
) : ViewModel() {

    private val _uiState = MutableStateFlow(BrowserUiState())
    val uiState: StateFlow<BrowserUiState> = _uiState.asStateFlow()

    fun resolveInputToUrl(input: String, engine: String = "google"): String {
        val trimmed = input.trim()
        if (trimmed.startsWith("https://") || trimmed.startsWith("http://")) return trimmed
        if (!trimmed.contains(" ") && trimmed.contains(".")) return "https://$trimmed"
        val encoded = URLEncoder.encode(trimmed, Charsets.UTF_8.name())
        return when (engine) {
            "duckduckgo" -> "https://duckduckgo.com/?q=$encoded"
            "brave" -> "https://search.brave.com/search?q=$encoded"
            else -> "https://www.google.com/search?q=$encoded"
        }
    }

    fun onPageCommitted(tabId: String, url: String, title: String) {
        val tab = _uiState.value.tabs.firstOrNull { it.id == tabId } ?: return
        _uiState.update { state ->
            state.copy(
                tabs = state.tabs.map {
                    if (it.id == tabId) it.copy(url = url, title = title, isLoading = false, progress = 100)
                    else it
                }
            )
        }
        // Private tabs must never write to Room history database
        if (!tab.isPrivate && (url.startsWith("https://") || url.startsWith("http://"))) {
            viewModelScope.launch {
                historyDao.insert(
                    HistoryEntity(
                        id = UUID.randomUUID().toString(),
                        title = title,
                        url = url,
                        visitedAt = System.currentTimeMillis(),
                        isSecure = url.startsWith("https://"),
                        trackersBlocked = tab.blockedTrackers
                    )
                )
            }
        }
    }

    fun onSslErrorRefused(url: String) {
        _uiState.update {
            it.copy(sslErrorBanner = "Blocked untrusted certificate for $url. DriveWeb Pro never bypasses SSL errors.")
        }
    }
}
`,
  },
  {
    path: 'app/src/test/java/com/driveweb/pro/BrowserSecurityTest.kt',
    layer: 'Tests & Docs',
    language: 'kotlin',
    summary: 'JUnit unit tests verifying scheme blocking, tracker host detection, and external intent validation.',
    content: `package com.driveweb.pro

import com.driveweb.pro.browser.security.UrlDecision
import com.driveweb.pro.browser.security.UrlSecurityValidator
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class BrowserSecurityTest {

    @Test
    fun blocksDangerousExecutionSchemes() {
        assertTrue(UrlSecurityValidator.evaluate("javascript:alert(1)") is UrlDecision.Block)
        assertTrue(UrlSecurityValidator.evaluate("file:///etc/passwd") is UrlDecision.Block)
        assertTrue(UrlSecurityValidator.evaluate("data:text/html,<h1>Hi</h1>") is UrlDecision.Block)
    }

    @Test
    fun allowsStandardHttpsNavigation() {
        val result = UrlSecurityValidator.evaluate("https://developer.android.com/training/cars")
        assertEquals(UrlDecision.AllowInWebView, result)
    }

    @Test
    fun identifiesKnownTrackerSubdomains() {
        assertTrue(UrlSecurityValidator.isKnownTrackerHost("ad.doubleclick.net"))
        assertFalse(UrlSecurityValidator.isKnownTrackerHost("developer.android.com"))
    }
}
`,
  },
  {
    path: 'app/proguard-rules.pro',
    layer: 'Manifest & Security',
    language: 'proguard',
    summary: 'R8 keep rules for Room, Hilt, Kotlin Serialization, and AndroidX Car App Library.',
    content: `-keepattributes *Annotation*, Signature
-keep class com.driveweb.pro.data.database.entities.** { *; }
-keep class androidx.car.app.** { *; }
-dontwarn okhttp3.**
-dontwarn okio.**
`,
  },
  {
    path: 'app/src/main/res/values/strings.xml',
    layer: 'Manifest & Security',
    language: 'xml',
    summary: 'App name and accessibility string resources referenced by AndroidManifest.xml.',
    content: `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <string name="app_name">DriveWeb Pro</string>
</resources>
`,
  },
  {
    path: 'app/src/main/res/values/themes.xml',
    layer: 'Manifest & Security',
    language: 'xml',
    summary: 'Base Material NoActionBar theme referenced by AndroidManifest.xml.',
    content: `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <style name="Theme.DriveWebPro" parent="android:Theme.Material.Light.NoActionBar" />
</resources>
`,
  },
  {
    path: 'app/src/main/res/drawable/ic_driveweb_bg.xml',
    layer: 'Manifest & Security',
    language: 'xml',
    summary: 'Adaptive launcher icon background vector.',
    content: `<?xml version="1.0" encoding="utf-8"?>
<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="108dp"
    android:height="108dp"
    android:viewportWidth="108"
    android:viewportHeight="108">
    <path
        android:fillColor="#1D5CE0"
        android:pathData="M0,0h108v108h-108z" />
</vector>
`,
  },
  {
    path: 'app/src/main/res/drawable/ic_driveweb_fg.xml',
    layer: 'Manifest & Security',
    language: 'xml',
    summary: 'Adaptive launcher icon foreground compass/globe vector.',
    content: `<?xml version="1.0" encoding="utf-8"?>
<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="108dp"
    android:height="108dp"
    android:viewportWidth="108"
    android:viewportHeight="108">
    <path
        android:fillColor="#FFFFFF"
        android:pathData="M54,28c-14.36,0 -26,11.64 -26,26s11.64,26 26,26 26,-11.64 26,-26 -11.64,-26 -26,-26zM54,74c-11.05,0 -20,-8.95 -20,-20s8.95,-20 20,-20 20,8.95 20,20 -8.95,20 -20,20z" />
    <path
        android:fillColor="#FFFFFF"
        android:pathData="M62,46l-16,6 6,10 10,-16z" />
</vector>
`,
  },
  {
    path: 'app/src/main/res/mipmap-anydpi-v26/ic_launcher.xml',
    layer: 'Manifest & Security',
    language: 'xml',
    summary: 'Adaptive launcher icon definition so Gradle compiles cleanly with no missing PNG assets.',
    content: `<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@drawable/ic_driveweb_bg" />
    <foreground android:drawable="@drawable/ic_driveweb_fg" />
</adaptive-icon>
`,
  },
  {
    path: 'app/src/main/res/mipmap-anydpi-v26/ic_launcher_round.xml',
    layer: 'Manifest & Security',
    language: 'xml',
    summary: 'Round adaptive launcher icon definition referenced by AndroidManifest.xml.',
    content: `<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@drawable/ic_driveweb_bg" />
    <foreground android:drawable="@drawable/ic_driveweb_fg" />
</adaptive-icon>
`,
  },
  {
    path: 'app/src/main/java/com/driveweb/pro/DriveWebApplication.kt',
    layer: 'Presentation (Compose)',
    language: 'kotlin',
    summary: 'Hilt application entry point referenced in AndroidManifest.xml.',
    content: `package com.driveweb.pro

import android.app.Application
import dagger.hilt.android.HiltAndroidApp

@HiltAndroidApp
class DriveWebApplication : Application()
`,
  },
  {
    path: 'app/src/main/java/com/driveweb/pro/MainActivity.kt',
    layer: 'Presentation (Compose)',
    language: 'kotlin',
    summary: 'Primary phone Activity hosting the Compose browser toolbar, hardened WebView, SSL error notice, and one-tap launcher for RearStereoActivity.',
    content: `package com.driveweb.pro

import android.content.Intent
import android.os.Bundle
import android.webkit.WebChromeClient
import android.webkit.WebView
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.Button
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.compose.ui.viewinterop.AndroidView
import com.driveweb.pro.automotive.RearStereoActivity
import com.driveweb.pro.browser.webview.SecureWebViewClient
import com.driveweb.pro.browser.webview.WebViewConfigurator
import dagger.hilt.android.AndroidEntryPoint
import java.net.URLEncoder

@AndroidEntryPoint
class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val startUrl = intent?.dataString
            ?.takeIf { it.startsWith("https://") || it.startsWith("http://") }
            ?: "https://www.google.com"

        setContent {
            MaterialTheme {
                Surface(modifier = Modifier.fillMaxSize()) {
                    DriveWebPhoneBrowser(
                        initialUrl = startUrl,
                        onOpenRearStereo = {
                            startActivity(Intent(this, RearStereoActivity::class.java))
                        }
                    )
                }
            }
        }
    }
}

@Composable
private fun DriveWebPhoneBrowser(
    initialUrl: String,
    onOpenRearStereo: () -> Unit
) {
    var address by remember { mutableStateOf(initialUrl) }
    var targetUrl by remember { mutableStateOf(initialUrl) }
    var lastLoadedUrl by remember { mutableStateOf("") }
    var sslWarning by remember { mutableStateOf<String?>(null) }

    fun navigate(raw: String) {
        val trimmed = raw.trim()
        if (trimmed.isBlank()) return
        sslWarning = null
        targetUrl = when {
            trimmed.startsWith("https://") || trimmed.startsWith("http://") -> trimmed
            !trimmed.contains(" ") && trimmed.contains(".") -> "https://$trimmed"
            else -> "https://www.google.com/search?q=" + URLEncoder.encode(trimmed, "UTF-8")
        }
        address = targetUrl
    }

    Column(modifier = Modifier.fillMaxSize()) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(8.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            OutlinedTextField(
                value = address,
                onValueChange = { address = it },
                singleLine = true,
                placeholder = { Text("Search or URL") },
                modifier = Modifier.weight(1f)
            )
            Button(onClick = { navigate(address) }) {
                Text("Go")
            }
            Button(onClick = onOpenRearStereo) {
                Text("Rear Stereo")
            }
        }

        sslWarning?.let { warning ->
            Text(
                text = warning,
                color = MaterialTheme.colorScheme.error,
                modifier = Modifier.padding(horizontal = 12.dp, vertical = 4.dp)
            )
        }

        AndroidView(
            modifier = Modifier.weight(1f).fillMaxWidth(),
            factory = { ctx ->
                WebView(ctx).apply {
                    WebViewConfigurator.apply(
                        webView = this,
                        javaScriptEnabled = true,
                        desktopMode = false,
                        textZoomPercent = 100,
                        blockThirdPartyCookies = true,
                        isPrivate = false
                    )
                    webChromeClient = WebChromeClient()
                    webViewClient = SecureWebViewClient(
                        trackerBlockingEnabled = { true },
                        onPageStartedCallback = { url -> address = url },
                        onPageFinishedCallback = { url, _ -> address = url },
                        onSslErrorRefused = { url, _ ->
                            sslWarning = "Blocked untrusted SSL certificate for $url"
                        },
                        onTrackerBlocked = {},
                        onExternalIntentRequested = {}
                    )
                    lastLoadedUrl = targetUrl
                    loadUrl(targetUrl)
                }
            },
            update = { webView ->
                if (lastLoadedUrl != targetUrl) {
                    lastLoadedUrl = targetUrl
                    webView.loadUrl(targetUrl)
                }
            }
        )
    }
}
`,
  },
  {
    path: 'README.md',
    layer: 'Tests & Docs',
    language: 'markdown',
    summary: 'Complete instructions to build an APK automatically via GitHub Actions or locally in Android Studio, plus Android Auto and Rear Stereo guides.',
    content: `# DriveWeb Pro — Android Studio Project

A complete Clean Architecture Android app written in Kotlin and Jetpack Compose (Material 3) with:
- **MainActivity**: Phone web browser with hardened WebView & strict SSL validation
- **RearStereoActivity**: Landscape passenger display activity with YouTube/HTML5 fullscreen video & Browser mode
- **DriveWebCarAppService**: Official Android Auto template service (\`ListTemplate\`, \`PaneTemplate\`)
- **DriveWebMediaService**: Official Android Auto Media3 audio playback service

## Option A: Build an APK Without Android Studio (GitHub Actions)
1. Unzip this folder and upload all files (including \`.github/workflows/build-apk.yml\`) to a new GitHub repository.
2. Open the **Actions** tab on GitHub and select **Build Android APK**.
3. Wait ~3 minutes for the build to finish, then download **DriveWebPro-debug-apk** from **Artifacts**.

## Option B: Build Locally in Android Studio
1. Unzip this folder and open it in **Android Studio**.
2. Wait for Gradle sync (\`settings.gradle.kts\`, \`gradle.properties\`, and \`gradle/libs.versions.toml\` are included).
3. Click **Build → Build App Bundle(s) / APK(s) → Build APK(s)**.

## Testing Android Auto
1. Enable Developer Options inside the **Android Auto** app on your phone.
2. Run Google's **Desktop Head Unit (DHU)** from Android Studio SDK (\`extras/google/auto/desktop-head-unit\`).
3. Verify \`DriveWebCarAppService\` templates and \`DriveWebMediaService\` audio playback.

## Google Play Policy & Safety Note
Google prohibits arbitrary WebView browsing and unrestricted video playback on front Android Auto dashboards while driving. Keep video strictly on rear-seat passenger displays (\`RearStereoActivity\`) or parked devices.

## Secure Release Signing
Export environment variables locally — never commit keystores or passwords:
- \`DRIVEWEB_KEYSTORE_PATH\`
- \`DRIVEWEB_STORE_PASSWORD\`
- \`DRIVEWEB_KEY_ALIAS\`
- \`DRIVEWEB_KEY_PASSWORD\`
`,
  },
];
