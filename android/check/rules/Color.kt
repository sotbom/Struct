package android.graphics

/** Stands in for Android's own, because this check runs without a phone */
object Color { @JvmStatic fun parseColor(s: String): Int = if (s.startsWith("#")) s.drop(1).toLong(16).toInt() or 0xff000000.toInt() else throw IllegalArgumentException(s) }
