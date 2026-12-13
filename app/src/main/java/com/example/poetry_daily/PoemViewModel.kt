package com.example.poetry_daily

import android.app.Application
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.example.poetry_daily.data.AuthorBioState
import com.example.poetry_daily.data.AuthorSummary
import com.example.poetry_daily.data.AuthorYears
import com.example.poetry_daily.data.FilterState
import com.example.poetry_daily.data.PoemEntry
import com.example.poetry_daily.data.PoemRepository
import com.example.poetry_daily.data.PreferencesRepository
import com.example.poetry_daily.data.UserPrefs
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import java.text.Collator
import java.util.Locale

enum class AppTab { TODAY, RANDOM, AUTHORS, FAVORITES }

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
    var authorYears: Map<String, AuthorYears> = emptyMap()
        private set

    private val _state = MutableStateFlow<UiState>(UiState.Loading)
    val state: StateFlow<UiState> = _state

    private val _tab = MutableStateFlow(AppTab.TODAY)
    val tab: StateFlow<AppTab> = _tab

    private val _authors = MutableStateFlow<List<AuthorSummary>?>(null)
    val authors: StateFlow<List<AuthorSummary>?> = _authors

    private val _selectedAuthor = MutableStateFlow<AuthorSummary?>(null)
    val selectedAuthor: StateFlow<AuthorSummary?> = _selectedAuthor

    private val _authorBio = MutableStateFlow<AuthorBioState>(AuthorBioState.Loading)
    val authorBio: StateFlow<AuthorBioState> = _authorBio

    private val _filterState = MutableStateFlow(FilterState())
    val filterState: StateFlow<FilterState> = _filterState

    private val _allAuthorNames = MutableStateFlow<List<String>>(emptyList())
    val allAuthorNames: StateFlow<List<String>> = _allAuthorNames

    private val _authorSearchQuery = MutableStateFlow("")
    val authorSearchQuery: StateFlow<String> = _authorSearchQuery

    private val _authorYearFilterEnabled = MutableStateFlow(false)
    val authorYearFilterEnabled: StateFlow<Boolean> = _authorYearFilterEnabled

    private val _authorYearRange = MutableStateFlow(1621 to 1987)
    val authorYearRange: StateFlow<Pair<Int, Int>> = _authorYearRange

    val prefs: StateFlow<UserPrefs> = prefsRepo.prefs.stateIn(
        scope = viewModelScope,
        started = SharingStarted.Eagerly,
        initialValue = UserPrefs(),
    )

    val favoriteIds: StateFlow<Set<Int>> = prefsRepo.favorites.stateIn(
        scope = viewModelScope,
        started = SharingStarted.Eagerly,
        initialValue = emptySet(),
    )

    private val _favoriteEntries = MutableStateFlow<List<PoemEntry>>(emptyList())
    val favoriteEntries: StateFlow<List<PoemEntry>> = _favoriteEntries

    init {
        loadToday()
        viewModelScope.launch(Dispatchers.IO) {
            authorYears = repository.loadAuthorYears()
        }
        viewModelScope.launch {
            prefsRepo.favorites.collect { ids ->
                val poems = withContext(Dispatchers.IO) { getPoems() }
                val collator = Collator.getInstance(Locale("uk"))
                _favoriteEntries.value = poems.filter { it.tid in ids }
                    .sortedWith { a, b ->
                        val c = collator.compare(a.author, b.author)
                        if (c != 0) c else collator.compare(a.title, b.title)
                    }
            }
        }
    }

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

    fun showFavorites() {
        _tab.value = AppTab.FAVORITES
    }

    fun toggleFavorite(entry: PoemEntry) = viewModelScope.launch {
        val isAdding = entry.tid !in favoriteIds.value
        prefsRepo.toggleFavorite(entry.tid)
        if (isAdding) {
            val body = (_state.value as? UiState.Success)
                ?.takeIf { it.entry.tid == entry.tid }?.body
            if (body != null) withContext(Dispatchers.IO) { repository.cacheBody(entry.tid, body) }
        }
    }

    private suspend fun fetchBodyWithCache(entry: PoemEntry): String {
        val cached = withContext(Dispatchers.IO) { repository.getCachedBody(entry.tid) }
        if (cached != null) return cached
        return repository.fetchBody(entry.url).also { body ->
            if (entry.tid in favoriteIds.value) {
                withContext(Dispatchers.IO) { repository.cacheBody(entry.tid, body) }
            }
        }
    }

    companion object {
        private val ukCollator: Collator get() = Collator.getInstance(Locale("uk"))
        fun isValidAuthorName(name: String): Boolean =
            name.firstOrNull()?.let { it.isLetter() && it.isUpperCase() } == true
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
            val list = ensureAuthorListCached()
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
                val body = fetchBodyWithCache(entry)
                _state.value = UiState.Success(entry, body)
            } catch (e: Exception) {
                _state.value = UiState.Error(e.message ?: "Unknown error")
            }
        }
    }

    fun updateFilter(state: FilterState) {
        _filterState.value = state
    }

    fun setAuthorSearch(query: String) {
        _authorSearchQuery.value = query
    }

    fun applyAuthorYearFilter(enabled: Boolean, min: Int, max: Int) {
        _authorYearFilterEnabled.value = enabled
        _authorYearRange.value = min to max
    }

    fun ensureAuthorNamesLoaded() {
        if (_allAuthorNames.value.isNotEmpty()) return
        viewModelScope.launch {
            val poems = getPoems()
            _allAuthorNames.value = withContext(Dispatchers.Default) {
                val collator = Collator.getInstance(Locale("uk"))
                poems.map { it.author }
                    .distinct()
                    .filter { name -> name.firstOrNull()?.let { it.isLetter() && it.isUpperCase() } == true }
                    .sortedWith { a, b -> collator.compare(a, b) }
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
                val body = fetchBodyWithCache(entry)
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
                val filter = _filterState.value
                val eligible = withContext(Dispatchers.Default) {
                    poems.filter { poem ->
                        val authorOk = filter.excludedAuthors.isEmpty() ||
                                poem.author !in filter.excludedAuthors
                        val yearOk = if (!filter.yearFilterEnabled) true else {
                            val years = authorYears[poem.author]
                            years?.born != null &&
                                    years.born >= filter.birthYearMin &&
                                    years.born <= filter.birthYearMax
                        }
                        authorOk && yearOk
                    }
                }
                val entry = (if (eligible.isNotEmpty()) eligible else poems).random()
                val body = fetchBodyWithCache(entry)
                _state.value = UiState.Success(entry, body)
            } catch (e: Exception) {
                _state.value = UiState.Error(e.message ?: "Unknown error")
            }
        }
    }

    private suspend fun ensureAuthorListCached(): List<AuthorSummary> =
        cachedAuthors ?: run {
            val poems = getPoems()
            val collator = ukCollator
            poems.groupBy { it.author }
                .filter { (name, _) -> isValidAuthorName(name) }
                .map { (name, authorPoems) ->
                    AuthorSummary(name, authorPoems.sortedWith { a, b -> collator.compare(a.title, b.title) })
                }
                .sortedWith { a, b -> collator.compare(a.name, b.name) }
                .also { cachedAuthors = it }
        }

    private fun loadAuthorList() {
        viewModelScope.launch {
            _authors.value = ensureAuthorListCached()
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
