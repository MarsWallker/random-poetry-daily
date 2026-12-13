package com.example.poetry_daily.data

import android.content.Context
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import okhttp3.OkHttpClient
import okhttp3.Request
import org.json.JSONObject
import java.security.SecureRandom
import java.security.cert.X509Certificate
import java.time.LocalDate
import javax.net.ssl.SSLContext
import javax.net.ssl.TrustManager
import javax.net.ssl.X509TrustManager

class PoemRepository(private val context: Context) {

    // Trust-all SSL — ukrlib.com.ua uses a legacy cert configuration
    private val client: OkHttpClient by lazy {
        val trustAll = arrayOf<TrustManager>(object : X509TrustManager {
            override fun checkClientTrusted(chain: Array<X509Certificate>, authType: String) {}
            override fun checkServerTrusted(chain: Array<X509Certificate>, authType: String) {}
            override fun getAcceptedIssuers(): Array<X509Certificate> = arrayOf()
        })
        val ssl = SSLContext.getInstance("TLS").apply { init(null, trustAll, SecureRandom()) }
        OkHttpClient.Builder()
            .sslSocketFactory(ssl.socketFactory, trustAll[0] as X509TrustManager)
            .hostnameVerifier { _, _ -> true }
            .build()
    }

    suspend fun loadPoems(): List<PoemEntry> = withContext(Dispatchers.IO) {
        val json = context.assets.open("poems_index.json").bufferedReader().readText()
        val works = JSONObject(json).getJSONArray("works")
        (0 until works.length())
            .map { works.getJSONObject(it) }
            .filter { it.optBoolean("isPoem", false) }
            .map {
                PoemEntry(
                    tid = it.getInt("tid"),
                    url = it.getString("url"),
                    title = it.getString("title"),
                    author = it.getString("author"),
                    wordCount = it.getInt("wordCount"),
                )
            }
    }

    fun selectToday(poems: List<PoemEntry>): PoemEntry {
        val seed = LocalDate.now().toString().hashCode().toLong()
        val index = ((seed % poems.size) + poems.size) % poems.size
        return poems[index.toInt()]
    }

    fun loadAuthorYears(): Map<String, AuthorYears> {
        val json = context.assets.open("author_years.json").bufferedReader().readText()
        val obj = JSONObject(json)
        return obj.keys().asSequence().associate { name ->
            val entry = obj.getJSONObject(name)
            name to AuthorYears(
                born = if (entry.isNull("born")) null else entry.getInt("born"),
                died = if (entry.isNull("died")) null else entry.getInt("died"),
            )
        }
    }

    private val cacheDir: java.io.File
        get() = java.io.File(context.filesDir, "poem_cache").also { it.mkdirs() }

    fun getCachedBody(tid: Int): String? =
        java.io.File(cacheDir, "$tid.txt").takeIf { it.exists() }?.readText()

    fun cacheBody(tid: Int, body: String) =
        java.io.File(cacheDir, "$tid.txt").writeText(body)

    suspend fun fetchBody(url: String): String = withContext(Dispatchers.IO) {
        parsePoem(fetchHtml(url) ?: error("Empty response for $url"))
    }

    suspend fun fetchAuthorId(poemUrl: String): Int? = withContext(Dispatchers.IO) {
        val html = fetchHtml(poemUrl) ?: return@withContext null
        Regex("""/books/author\.php\?id=(\d+)""").find(html)?.groupValues?.get(1)?.toIntOrNull()
    }

    suspend fun fetchAuthorBio(authorId: Int): String = withContext(Dispatchers.IO) {
        val html = fetchHtml("https://www.ukrlib.com.ua/books/author.php?id=$authorId")
            ?: return@withContext ""
        parseAuthorBio(html)
    }

    private suspend fun fetchHtml(url: String): String? = withContext(Dispatchers.IO) {
        val request = Request.Builder()
            .url(url)
            .header("User-Agent", "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:120.0) Gecko/20100101 Firefox/120.0")
            .header("Accept-Language", "uk-UA,uk;q=0.9")
            .build()
        val bytes = try {
            client.newCall(request).execute().use { it.body?.bytes() }
        } catch (e: Exception) { null } ?: return@withContext null

        val preview = bytes.take(500).toByteArray().toString(Charsets.ISO_8859_1)
        val encoding = if (preview.contains("charset=utf-8", ignoreCase = true)) "UTF-8" else "windows-1251"
        bytes.toString(charset(encoding))
    }

    private fun parsePoem(html: String): String {
        val start = html.indexOf("<article")
        val end = html.indexOf("</article>", start)
        if (start == -1 || end == -1) error("Could not find article content")

        return html.substring(start, end)
            .replace(Regex("<script[^>]*>[\\s\\S]*?</script>", RegexOption.IGNORE_CASE), "")
            .replace(Regex("<style[^>]*>[\\s\\S]*?</style>", RegexOption.IGNORE_CASE), "")
            .replace(Regex("<br\\s*/?>", RegexOption.IGNORE_CASE), "\n")
            .replace(Regex("</p>", RegexOption.IGNORE_CASE), "\n")
            .replace(Regex("<[^>]+>"), "")
            .replace("&nbsp;", " ").replace("&amp;", "&")
            .replace("&lt;", "<").replace("&gt;", ">")
            .replace("&quot;", "\"").replace("&#39;", "'")
            .lines().map { it.trim() }.joinToString("\n")
            .replace(Regex("\n{3,}"), "\n\n")
            .trim()
    }

    private fun parseAuthorBio(html: String): String {
        // Try og:description meta tag first (usually a clean one-liner bio)
        val ogDesc = Regex("""<meta[^>]*property="og:description"[^>]*content="([^"]{20,})"""")
            .find(html)?.groupValues?.get(1)?.trim()
        if (!ogDesc.isNullOrBlank()) return ogDesc

        // Fall back to first substantial paragraph inside the article
        val start = html.indexOf("<article")
        val end = html.indexOf("</article>", start)
        if (start == -1 || end == -1) return ""

        return html.substring(start, end)
            .replace(Regex("<script[^>]*>[\\s\\S]*?</script>", RegexOption.IGNORE_CASE), "")
            .replace(Regex("<[^>]+>"), " ")
            .replace("&nbsp;", " ").replace("&amp;", "&")
            .replace(Regex("\\s+"), " ")
            .trim()
            .take(600)
    }
}
