package com.example.poetry_daily

import android.app.Application
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.example.poetry_daily.data.PoemEntry
import com.example.poetry_daily.data.PoemRepository
import com.example.poetry_daily.data.PreferencesRepository
import com.example.poetry_daily.data.UserPrefs
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch

sealed class UiState {
    object Loading : UiState()
    data class Success(val entry: PoemEntry, val body: String) : UiState()
    data class Error(val message: String) : UiState()
}

class PoemViewModel(application: Application) : AndroidViewModel(application) {

    private val repository = PoemRepository(application)
    private val prefsRepo = PreferencesRepository(application)

    private val _state = MutableStateFlow<UiState>(UiState.Loading)
    val state: StateFlow<UiState> = _state

    val prefs: StateFlow<UserPrefs> = prefsRepo.prefs.stateIn(
        scope = viewModelScope,
        started = SharingStarted.Eagerly,
        initialValue = UserPrefs(),
    )

    init { load() }

    fun retry() = load()
    fun setFontSize(size: Int) = viewModelScope.launch { prefsRepo.setFontSize(size) }
    fun setTheme(theme: String) = viewModelScope.launch { prefsRepo.setTheme(theme) }

    private fun load() {
        viewModelScope.launch {
            _state.value = UiState.Loading
            try {
                val poems = repository.loadPoems()
                val entry = repository.selectToday(poems)
                val body = repository.fetchBody(entry.url)
                _state.value = UiState.Success(entry, body)
            } catch (e: Exception) {
                _state.value = UiState.Error(e.message ?: "Unknown error")
            }
        }
    }
}
