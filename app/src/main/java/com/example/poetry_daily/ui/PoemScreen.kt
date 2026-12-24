package com.example.poetry_daily.ui

import android.content.Intent
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.compose.BackHandler
import androidx.activity.result.PickVisualMediaRequest
import androidx.activity.result.contract.ActivityResultContracts
import androidx.activity.result.contract.ActivityResultContracts.PickVisualMedia
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.ArrowBack
import androidx.compose.material.icons.filled.Favorite
import androidx.compose.material.icons.filled.FavoriteBorder
import androidx.compose.material.icons.filled.Share
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.res.vectorResource
import com.example.poetry_daily.R
import androidx.compose.material.icons.filled.Home
import androidx.compose.material.icons.filled.Person
import androidx.compose.material.icons.filled.Refresh
import androidx.compose.material.icons.filled.Search
import androidx.compose.material.icons.filled.Settings
import androidx.compose.material3.Button
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.IconToggleButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.luminance
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontStyle
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.viewmodel.compose.viewModel
import coil.compose.AsyncImage
import com.example.poetry_daily.AppTab
import com.example.poetry_daily.PoemViewModel
import com.example.poetry_daily.UiState
import java.io.File

// Returns a readable text color (near-black or near-white) for the given background hex.
// Uses WCAG luminance threshold so both choices give ≥4.5:1 contrast ratio.
private fun readableColorFor(bgHex: String): Color {
    val color = Color(android.graphics.Color.parseColor(bgHex))
    return if (color.luminance() > 0.179f) Color(0xFF1C1B1F) else Color(0xFFE6E1E5)
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun PoemScreen(vm: PoemViewModel = viewModel()) {
    val state by vm.state.collectAsState()
    val prefs by vm.prefs.collectAsState()
    val tab by vm.tab.collectAsState()
    val favoriteIds by vm.favoriteIds.collectAsState()
    val favoriteEntries by vm.favoriteEntries.collectAsState()
    val authors by vm.authors.collectAsState()
    val selectedAuthor by vm.selectedAuthor.collectAsState()
    val filterState by vm.filterState.collectAsState()
    val allAuthorNames by vm.allAuthorNames.collectAsState()
    val authorSearchQuery by vm.authorSearchQuery.collectAsState()
    val authorYearFilterEnabled by vm.authorYearFilterEnabled.collectAsState()
    val authorYearRange by vm.authorYearRange.collectAsState()

    var showSettings by remember { mutableStateOf(false) }
    var showFilter by remember { mutableStateOf(false) }
    var showAuthorSearch by remember { mutableStateOf(false) }
    var showAuthorYearFilter by remember { mutableStateOf(false) }

    val photoPickerLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.PickVisualMedia(),
        onResult = { uri -> uri?.let { vm.saveBackgroundPhoto(it) } },
    )

    val authorFilterActive = authorYearFilterEnabled

    // When a solid background color is chosen, derive text/icon color from its luminance
    // so it's always readable regardless of the dark/light theme setting.
    val bgContentColor: Color? = remember(prefs.bgType, prefs.bgColor) {
        if (prefs.bgType == "color" && prefs.bgColor.isNotEmpty())
            readableColorFor(prefs.bgColor)
        else null
    }

    BackHandler(enabled = tab != AppTab.TODAY) {
        if (tab == AppTab.AUTHORS && selectedAuthor != null) {
            vm.closeAuthor()
        } else {
            vm.showToday()
        }
    }

    Box(modifier = Modifier.fillMaxSize()) {
        when (prefs.bgType) {
            "color" -> if (prefs.bgColor.isNotEmpty()) {
                Box(
                    Modifier
                        .fillMaxSize()
                        .background(Color(android.graphics.Color.parseColor(prefs.bgColor)))
                )
            }
            "photo" -> if (prefs.bgPhotoPath.isNotEmpty()) {
                AsyncImage(
                    model = File(prefs.bgPhotoPath),
                    contentDescription = null,
                    contentScale = ContentScale.Crop,
                    modifier = Modifier.fillMaxSize(),
                )
            }
        }

    Scaffold(
        containerColor = Color.Transparent,
        topBar = {
            val iconColor = bgContentColor ?: MaterialTheme.colorScheme.onSurface
            TopAppBar(
                title = {},
                navigationIcon = {
                    if (tab == AppTab.AUTHORS && selectedAuthor != null) {
                        IconButton(onClick = vm::closeAuthor) {
                            Icon(Icons.Default.ArrowBack, contentDescription = "Назад", tint = iconColor)
                        }
                    }
                },
                actions = {
                    if (tab == AppTab.RANDOM) {
                        IconButton(onClick = {
                            vm.ensureAuthorNamesLoaded()
                            showFilter = true
                        }) {
                            Icon(
                                imageVector = ImageVector.vectorResource(R.drawable.ic_filter),
                                contentDescription = "Фільтр",
                                tint = if (filterState.isActive) MaterialTheme.colorScheme.primary
                                       else iconColor,
                            )
                        }
                    }
                    if (tab == AppTab.AUTHORS && selectedAuthor == null) {
                        IconButton(onClick = { showAuthorSearch = !showAuthorSearch }) {
                            Icon(
                                Icons.Default.Search,
                                contentDescription = "Пошук",
                                tint = if (showAuthorSearch || authorSearchQuery.isNotBlank())
                                    MaterialTheme.colorScheme.primary
                                else iconColor,
                            )
                        }
                        IconButton(onClick = { showAuthorYearFilter = true }) {
                            Icon(
                                imageVector = ImageVector.vectorResource(R.drawable.ic_filter),
                                contentDescription = "Фільтр",
                                tint = if (authorFilterActive) MaterialTheme.colorScheme.primary
                                       else iconColor,
                            )
                        }
                    }
                    if (tab != AppTab.AUTHORS) {
                        IconButton(onClick = { showSettings = true }) {
                            Icon(Icons.Default.Settings, contentDescription = "Налаштування", tint = iconColor)
                        }
                    }
                },
                colors = TopAppBarDefaults.topAppBarColors(containerColor = Color.Transparent),
            )
        },
        bottomBar = {
            NavigationBar {
                NavigationBarItem(
                    selected = tab == AppTab.TODAY,
                    onClick = vm::showToday,
                    icon = { Icon(Icons.Default.Home, contentDescription = null) },
                    label = { Text("Сьогодні") },
                )
                NavigationBarItem(
                    selected = tab == AppTab.RANDOM,
                    onClick = vm::showRandom,
                    icon = { Icon(Icons.Default.Refresh, contentDescription = null) },
                    label = { Text("Випадкова") },
                )
                NavigationBarItem(
                    selected = tab == AppTab.AUTHORS,
                    onClick = vm::showAuthors,
                    icon = { Icon(Icons.Default.Person, contentDescription = null) },
                    label = { Text("Автори") },
                )
                NavigationBarItem(
                    selected = tab == AppTab.FAVORITES,
                    onClick = vm::showFavorites,
                    icon = { Icon(Icons.Default.Favorite, contentDescription = null) },
                    label = { Text("Вибрані") },
                )
            }
        },
    ) { innerPadding ->
        val currentEntry = (state as? UiState.Success)?.entry
        when (tab) {
            AppTab.AUTHORS -> AuthorsScreen(
                authors = authors,
                selectedAuthor = selectedAuthor,
                onSelectAuthor = vm::selectAuthor,
                onOpenPoem = { poem ->
                    vm.showPoem(poem)
                },
                searchQuery = authorSearchQuery,
                onSearchQueryChange = vm::setAuthorSearch,
                showSearch = showAuthorSearch,
                yearFilterEnabled = authorYearFilterEnabled,
                yearRange = authorYearRange,
                authorYears = vm.authorYears,
                modifier = Modifier.padding(innerPadding),
            )
            AppTab.FAVORITES -> FavoritesScreen(
                entries = favoriteEntries,
                onOpenPoem = vm::showPoem,
                onRemoveFavorite = vm::toggleFavorite,
                modifier = Modifier.padding(innerPadding),
            )
            else -> {
                val context = LocalContext.current
                PoemContent(
                    state = state,
                    fontSize = prefs.fontSize,
                    contentColor = bgContentColor,
                    onRetry = vm::retry,
                    onAuthorClick = vm::showAuthorByName,
                    isFavorited = currentEntry?.tid in favoriteIds,
                    onToggleFavorite = { currentEntry?.let { vm.toggleFavorite(it) } },
                    onShare = {
                        currentEntry?.let { entry ->
                            context.startActivity(Intent.createChooser(Intent().apply {
                                action = Intent.ACTION_SEND
                                type = "text/plain"
                                putExtra(Intent.EXTRA_TEXT, "https://poetychne-kazyno.up.railway.app/?tid=${entry.tid}")
                            }, null))
                        }
                    },
                    modifier = Modifier.padding(innerPadding),
                )
            }
        }
    }

    if (showFilter) {
        FilterBottomSheet(
            filterState = filterState,
            allAuthorNames = allAuthorNames,
            authorYears = vm.authorYears,
            onApply = vm::updateFilter,
            onDismiss = { showFilter = false },
        )
    }

    if (showAuthorYearFilter) {
        AuthorYearFilterSheet(
            enabled = authorYearFilterEnabled,
            yearMin = authorYearRange.first,
            yearMax = authorYearRange.second,
            onApply = vm::applyAuthorYearFilter,
            onDismiss = { showAuthorYearFilter = false },
        )
    }

    if (showSettings) {
        SettingsBottomSheet(
            prefs = prefs,
            onFontSize = { vm.setFontSize(it) },
            onTheme = { vm.setTheme(it) },
            onBgNone = vm::clearBackground,
            onBgColor = vm::setBgColor,
            onBgPhoto = { photoPickerLauncher.launch(PickVisualMediaRequest(PickVisualMedia.ImageOnly)) },
            onDismiss = { showSettings = false },
        )
    }
    } // close outer Box
}

@Composable
private fun PoemContent(
    state: UiState,
    fontSize: Int,
    contentColor: Color?,
    onRetry: () -> Unit,
    onAuthorClick: (String) -> Unit,
    isFavorited: Boolean,
    onToggleFavorite: () -> Unit,
    onShare: () -> Unit,
    modifier: Modifier = Modifier,
) {
    Box(
        modifier = modifier
            .fillMaxSize()
            .padding(horizontal = 24.dp),
        contentAlignment = Alignment.Center,
    ) {
        when (state) {
            is UiState.Loading -> CircularProgressIndicator()

            is UiState.Error -> Column(horizontalAlignment = Alignment.CenterHorizontally) {
                Text(state.message, style = MaterialTheme.typography.bodyMedium)
                Spacer(Modifier.height(16.dp))
                Button(onClick = onRetry) { Text("Повторити") }
            }

            is UiState.Success -> {
                val textColor = contentColor ?: MaterialTheme.colorScheme.onSurface
                val secondaryColor = contentColor?.copy(alpha = 0.65f)
                    ?: MaterialTheme.colorScheme.onSurfaceVariant

                Column(
                    modifier = Modifier.verticalScroll(rememberScrollState()),
                ) {
                    Spacer(Modifier.height(8.dp))
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Text(
                            text = state.entry.title,
                            style = MaterialTheme.typography.headlineSmall,
                            color = textColor,
                            modifier = Modifier.weight(1f),
                        )
                        IconButton(onClick = onShare) {
                            Icon(
                                imageVector = Icons.Default.Share,
                                contentDescription = "Поділитися",
                                tint = secondaryColor,
                            )
                        }
                        IconToggleButton(checked = isFavorited, onCheckedChange = { onToggleFavorite() }) {
                            Icon(
                                imageVector = if (isFavorited) Icons.Default.Favorite else Icons.Default.FavoriteBorder,
                                contentDescription = if (isFavorited) "Видалити з вибраних" else "Додати до вибраних",
                                tint = if (isFavorited) MaterialTheme.colorScheme.primary
                                       else secondaryColor,
                            )
                        }
                    }
                    Spacer(Modifier.height(4.dp))
                    Text(
                        text = state.entry.author,
                        style = MaterialTheme.typography.bodyMedium,
                        fontStyle = FontStyle.Italic,
                        color = contentColor?.copy(alpha = 0.75f) ?: MaterialTheme.colorScheme.primary,
                        modifier = Modifier.clickable { onAuthorClick(state.entry.author) },
                    )
                    Spacer(Modifier.height(24.dp))
                    Text(
                        text = state.body,
                        style = MaterialTheme.typography.bodyLarge.copy(fontSize = fontSize.sp),
                        color = textColor,
                    )
                    Spacer(Modifier.height(24.dp))
                }
            }
        }
    }
}
