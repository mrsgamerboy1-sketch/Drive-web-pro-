package com.driveweb.pro.presentation.browser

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
