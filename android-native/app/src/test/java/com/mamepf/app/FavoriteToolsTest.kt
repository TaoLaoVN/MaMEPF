package com.mamepf.app

import com.mamepf.app.data.toggleFavorite
import org.junit.Assert.assertEquals
import org.junit.Test

class FavoriteToolsTest {
    @Test
    fun toggleKeepsOrderOfAdding() {
        val two = toggleFavorite(toggleFavorite(emptyList(), "sprinkler"), "voltage-drop")
        assertEquals(listOf("sprinkler", "voltage-drop"), two)
        assertEquals(listOf("voltage-drop"), toggleFavorite(two, "sprinkler"))
        assertEquals(listOf("voltage-drop", "sprinkler"), toggleFavorite(toggleFavorite(two, "sprinkler"), "sprinkler"))
    }
}
