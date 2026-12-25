package com.driveweb.pro.data.preferences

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
