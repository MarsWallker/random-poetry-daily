package com.example.poetry_daily.data

data class FilterState(
    val excludedAuthors: Set<String> = emptySet(),
    val yearFilterEnabled: Boolean = false,
    val birthYearMin: Int = 1621,
    val birthYearMax: Int = 1987,
) {
    val isActive: Boolean get() = excludedAuthors.isNotEmpty() || yearFilterEnabled
}
