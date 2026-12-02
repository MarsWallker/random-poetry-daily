package com.example.poetry_daily.ui

import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.example.poetry_daily.data.AuthorBioState
import com.example.poetry_daily.data.AuthorSummary
import com.example.poetry_daily.data.AuthorYears
import com.example.poetry_daily.data.PoemEntry

@Composable
fun AuthorsScreen(
    authors: List<AuthorSummary>?,
    selectedAuthor: AuthorSummary?,
    authorBio: AuthorBioState,
    onSelectAuthor: (AuthorSummary) -> Unit,
    onOpenPoem: (PoemEntry) -> Unit,
    searchQuery: String,
    onSearchQueryChange: (String) -> Unit,
    showSearch: Boolean,
    yearFilterEnabled: Boolean,
    yearRange: Pair<Int, Int>,
    authorYears: Map<String, AuthorYears>,
    modifier: Modifier = Modifier,
) {
    if (selectedAuthor != null) {
        AuthorDetailScreen(
            author = selectedAuthor,
            bioState = authorBio,
            onOpenPoem = onOpenPoem,
            modifier = modifier,
        )
    } else {
        AuthorListScreen(
            authors = authors,
            onSelectAuthor = onSelectAuthor,
            searchQuery = searchQuery,
            onSearchQueryChange = onSearchQueryChange,
            showSearch = showSearch,
            yearFilterEnabled = yearFilterEnabled,
            yearRange = yearRange,
            authorYears = authorYears,
            modifier = modifier,
        )
    }
}

@Composable
private fun AuthorListScreen(
    authors: List<AuthorSummary>?,
    onSelectAuthor: (AuthorSummary) -> Unit,
    searchQuery: String,
    onSearchQueryChange: (String) -> Unit,
    showSearch: Boolean,
    yearFilterEnabled: Boolean,
    yearRange: Pair<Int, Int>,
    authorYears: Map<String, AuthorYears>,
    modifier: Modifier = Modifier,
) {
    if (authors == null) {
        Box(modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
            CircularProgressIndicator()
        }
        return
    }

    val displayed = remember(authors, searchQuery, yearFilterEnabled, yearRange) {
        authors.filter { author ->
            val matchesSearch = searchQuery.isBlank() ||
                author.name.contains(searchQuery.trim(), ignoreCase = true)
            val matchesYear = if (!yearFilterEnabled) true else {
                val years = authorYears[author.name]
                years?.born != null && years.born in yearRange.first..yearRange.second
            }
            matchesSearch && matchesYear
        }
    }

    LazyColumn(modifier = modifier.fillMaxSize()) {
        if (showSearch) {
            item {
                OutlinedTextField(
                    value = searchQuery,
                    onValueChange = onSearchQueryChange,
                    placeholder = { Text("Пошук автора…") },
                    singleLine = true,
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(horizontal = 16.dp, vertical = 8.dp),
                )
            }
        }
        items(displayed, key = { it.name }) { author ->
            AuthorRow(author = author, onClick = { onSelectAuthor(author) })
            HorizontalDivider()
        }
        if (displayed.isEmpty() && authors.isNotEmpty()) {
            item {
                Box(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(vertical = 48.dp),
                    contentAlignment = Alignment.Center,
                ) {
                    Text(
                        text = "Нічого не знайдено",
                        style = MaterialTheme.typography.bodyMedium,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                }
            }
        }
    }
}

@Composable
private fun AuthorRow(author: AuthorSummary, onClick: () -> Unit) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .clickable(onClick = onClick)
            .padding(horizontal = 24.dp, vertical = 14.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Column(modifier = Modifier.weight(1f)) {
            Text(text = author.name, style = MaterialTheme.typography.bodyLarge)
        }
        Text(
            text = "${author.poems.size}",
            style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
        )
    }
}

@Composable
private fun AuthorDetailScreen(
    author: AuthorSummary,
    bioState: AuthorBioState,
    onOpenPoem: (PoemEntry) -> Unit,
    modifier: Modifier = Modifier,
) {
    LazyColumn(modifier = modifier.fillMaxSize()) {
        item {
            Column(modifier = Modifier.padding(horizontal = 24.dp)) {
                Spacer(Modifier.height(8.dp))
                Text(author.name, style = MaterialTheme.typography.headlineSmall)
                Spacer(Modifier.height(12.dp))
                when (bioState) {
                    is AuthorBioState.Loading -> CircularProgressIndicator()
                    is AuthorBioState.Ready -> if (bioState.bio.isNotBlank()) {
                        Text(
                            text = bioState.bio,
                            style = MaterialTheme.typography.bodyMedium,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                        )
                    }
                }
                Spacer(Modifier.height(24.dp))
                Text(
                    text = "Вірші (${author.poems.size})",
                    style = MaterialTheme.typography.labelLarge,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
                Spacer(Modifier.height(8.dp))
            }
            HorizontalDivider()
        }
        items(author.poems, key = { it.tid }) { poem ->
            PoemRow(poem = poem, onClick = { onOpenPoem(poem) })
            HorizontalDivider()
        }
    }
}

@Composable
private fun PoemRow(poem: PoemEntry, onClick: () -> Unit) {
    Text(
        text = poem.title,
        style = MaterialTheme.typography.bodyLarge,
        modifier = Modifier
            .fillMaxWidth()
            .clickable(onClick = onClick)
            .padding(horizontal = 24.dp, vertical = 12.dp),
    )
}
