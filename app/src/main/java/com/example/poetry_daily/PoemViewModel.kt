package com.example.poetry_daily

import android.app.Application
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.example.poetry_daily.data.AuthorBioState
import com.example.poetry_daily.data.AuthorSummary
import com.example.poetry_daily.data.PoemEntry
import com.example.poetry_daily.data.PoemRepository
import com.example.poetry_daily.data.PreferencesRepository
import com.example.poetry_daily.data.UserPrefs
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch

enum class AppTab { TODAY, RANDOM, AUTHORS }

sealed class UiState {
    object Loading : UiState()
    data class Success(val entry: PoemEntry, val body: String) : UiState()
    data class Error(val message: String) : UiState()
}

class PoemViewModel(application: Application) : AndroidViewModel(application) {

    private val repository = PoemRepository(application)
    private val prefsRepo = PreferencesRepository(application)

    private var cachedPoems: List<PoemEntry>? = null
    private var cachedAuthors: List<AuthorSummary>? = null

    private val _state = MutableStateFlow<UiState>(UiState.Loading)
    val state: StateFlow<UiState> = _state

    private val _tab = MutableStateFlow(AppTab.TODAY)
    val tab: StateFlow<AppTab> = _tab

    // Authors list (null = not yet loaded)
    private val _authors = MutableStateFlow<List<AuthorSummary>?>(null)
    val authors: StateFlow<List<AuthorSummary>?> = _authors

    // Currently open author detail
    private val _selectedAuthor = MutableStateFlow<AuthorSummary?>(null)
    val selectedAuthor: StateFlow<AuthorSummary?> = _selectedAuthor

    private val _authorBio = MutableStateFlow<AuthorBioState>(AuthorBioState.Loading)
    val authorBio: StateFlow<AuthorBioState> = _authorBio

    val prefs: StateFlow<UserPrefs> = prefsRepo.prefs.stateIn(
        scope = viewModelScope,
        started = SharingStarted.Eagerly,
        initialValue = UserPrefs(),
    )

    init { loadToday() }

    fun showToday() {
        if (_tab.value == AppTab.TODAY) return
        _tab.value = AppTab.TODAY
        loadToday()
    }

    fun showRandom() {
        _tab.value = AppTab.RANDOM
        loadRandom()
    }

    fun showAuthors() {
        _tab.value = AppTab.AUTHORS
        if (_authors.value == null) loadAuthorList()
    }

    fun selectAuthor(author: AuthorSummary) {
        _selectedAuthor.value = author
        _authorBio.value = AuthorBioState.Loading
        loadAuthorBio(author)
    }

    fun closeAuthor() {
        _selectedAuthor.value = null
    }

    fun showAuthorByName(name: String) {
        _tab.value = AppTab.AUTHORS
        viewModelScope.launch {
            val list = cachedAuthors ?: run {
                val poems = getPoems()
                poems.groupBy { it.author }
                    .map { (n, ps) -> AuthorSummary(n, ps.sortedBy { it.title }) }
                    .sortedBy { it.name }
                    .also { cachedAuthors = it }
            }
            _authors.value = list
            val author = list.find { it.name == name } ?: return@launch
            selectAuthor(author)
        }
    }

    fun showPoem(entry: PoemEntry) {
        _tab.value = AppTab.TODAY
        viewModelScope.launch {
            _state.value = UiState.Loading
            try {
                val body = repository.fetchBody(entry.url)
                _state.value = UiState.Success(entry, body)
            } catch (e: Exception) {
                _state.value = UiState.Error(e.message ?: "Unknown error")
            }
        }
    }

    fun retry() = when (_tab.value) {
        AppTab.RANDOM -> loadRandom()
        else -> loadToday()
    }

    fun setFontSize(size: Int) = viewModelScope.launch { prefsRepo.setFontSize(size) }
    fun setTheme(theme: String) = viewModelScope.launch { prefsRepo.setTheme(theme) }

    private suspend fun getPoems(): List<PoemEntry> =
        cachedPoems ?: repository.loadPoems().also { cachedPoems = it }

    private fun loadToday() {
        viewModelScope.launch {
            _state.value = UiState.Loading
            try {
                val poems = getPoems()
                val entry = repository.selectToday(poems)
                val body = repository.fetchBody(entry.url)
                _state.value = UiState.Success(entry, body)
            } catch (e: Exception) {
                _state.value = UiState.Error(e.message ?: "Unknown error")
            }
        }
    }

    private fun loadRandom() {
        viewModelScope.launch {
            _state.value = UiState.Loading
            try {
                val poems = getPoems()
                val entry = poems.random()
                val body = repository.fetchBody(entry.url)
                _state.value = UiState.Success(entry, body)
            } catch (e: Exception) {
                _state.value = UiState.Error(e.message ?: "Unknown error")
            }
        }
    }

    private fun loadAuthorList() {
        viewModelScope.launch {
            val poems = getPoems()
            val list = cachedAuthors ?: poems
                .groupBy { it.author }
                .map { (name, authorPoems) -> AuthorSummary(name, authorPoems.sortedBy { it.title }) }
                .sortedBy { it.name }
                .also { cachedAuthors = it }
            _authors.value = list
        }
    }

    private fun loadAuthorBio(author: AuthorSummary) {
        viewModelScope.launch {
            try {
                val sampleUrl = author.poems.first().url
                val authorId = repository.fetchAuthorId(sampleUrl)
                val bio = if (authorId != null) repository.fetchAuthorBio(authorId) else ""
                _authorBio.value = AuthorBioState.Ready(bio)
            } catch (e: Exception) {
                _authorBio.value = AuthorBioState.Ready("")
            }
        }
    }
}
