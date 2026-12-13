package com.example.poetry_daily.data

import android.content.Context
import androidx.datastore.core.DataStore
import androidx.datastore.preferences.core.Preferences
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.intPreferencesKey
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.datastore.preferences.core.stringSetPreferencesKey
import androidx.datastore.preferences.preferencesDataStore
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.map

private val Context.dataStore: DataStore<Preferences> by preferencesDataStore(name = "settings")

data class UserPrefs(val fontSize: Int = 16, val theme: String = "system")

class PreferencesRepository(private val context: Context) {

    private val FONT_SIZE = intPreferencesKey("font_size")
    private val THEME = stringPreferencesKey("theme")
    private val FAVORITES = stringSetPreferencesKey("favorites")

    val prefs: Flow<UserPrefs> = context.dataStore.data.map { p ->
        UserPrefs(
            fontSize = p[FONT_SIZE] ?: 16,
            theme = p[THEME] ?: "system",
        )
    }

    val favorites: Flow<Set<Int>> = context.dataStore.data.map { p ->
        p[FAVORITES]?.mapNotNull { it.toIntOrNull() }?.toSet() ?: emptySet()
    }

    suspend fun setFontSize(size: Int) {
        context.dataStore.edit { it[FONT_SIZE] = size }
    }

    suspend fun setTheme(theme: String) {
        context.dataStore.edit { it[THEME] = theme }
    }

    suspend fun toggleFavorite(tid: Int) {
        context.dataStore.edit { p ->
            val current = p[FAVORITES] ?: emptySet()
            val tidStr = tid.toString()
            p[FAVORITES] = if (tidStr in current) current - tidStr else current + tidStr
        }
    }
}
