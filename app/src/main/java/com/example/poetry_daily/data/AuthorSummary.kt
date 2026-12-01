package com.example.poetry_daily.data

data class AuthorSummary(
    val name: String,
    val poems: List<PoemEntry>,
)

sealed class AuthorBioState {
    object Loading : AuthorBioState()
    data class Ready(val bio: String) : AuthorBioState()
}
