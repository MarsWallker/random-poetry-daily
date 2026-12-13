package com.example.poetry_daily.data

data class AuthorSummary(
    val name: String,
    val poems: List<PoemEntry>,
)
