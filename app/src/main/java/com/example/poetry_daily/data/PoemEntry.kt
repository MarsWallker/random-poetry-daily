package com.example.poetry_daily.data

data class PoemEntry(
    val tid: Int,
    val url: String,
    val title: String,
    val author: String,
    val wordCount: Int,
)
