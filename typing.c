#include <stdio.h>
#include <string.h>
#include <time.h>
#include <ctype.h>
#include <stdlib.h>
#include <emscripten.h> // Include Emscripten helpers

// Helper function to count words (this function is fine)
int c_words(char *typed)
{
    int count = 0; 
    int word_c = 0;
    for(int i = 0; typed[i] != '\0'; i++)
    {
        if(isspace(typed[i]))
        {
            word_c = 0;
        }
        else if(!word_c)
        {
            word_c = 1;
            count++;
        }
    }
    return count;
}

// EMSCRIPTEN_KEEPALIVE_EXPORT
// This function will be callable from JavaScript
EMSCRIPTEN_KEEPALIVE
char* calculate_results(char *typed, char *original, double time_ta)
{
    int correct = 0, error = 0;
    int lentar = strlen(original);
    int lenty = strlen(typed);

    // --- NEW, SIMPLIFIED LOGIC ---
    
    // Iterate up to the length of the *original* paragraph
    for(int i = 0; i < lentar; i++)
    {
        if (i < lenty) 
        {
            // User typed *something* for this character position
            if (original[i] == typed[i])
            {
                correct++; // It's correct (this now includes spaces)
            }
            else
            {
                error++; // It's an error
            }
        } 
        else 
        {
            // User didn't type this character (missed)
            // The accuracy calculation (correct / lentar)
            // already penalizes this, so we don't add to 'error'.
        }
    }

    // Now, check for *extra* characters typed beyond the original
    if (lenty > lentar)
    {
        error += (lenty - lentar);
    }
    
    // --- END NEW LOGIC ---

    // This accuracy definition is (correct_chars / total_target_chars)
    double accuracy = (lentar == 0) ? 0 : ((double)correct / lentar) * 100;
    double minutes = time_ta / 60.0;
    double wpm = (minutes > 0) ? (c_words(typed) / minutes) : 0;
    
    // Allocate memory for the JSON result string.
    char *result_json = (char *)malloc(128 * sizeof(char));
    
    snprintf(result_json, 128, 
             "{\"accuracy\": %.2f, \"wpm\": %.2f, \"errors\": %d}", 
             accuracy, wpm, error);
    
    return result_json;
}

// Export a function to free the memory allocated in C
EMSCRIPTEN_KEEPALIVE
void free_result_string(char *str_ptr) {
    free(str_ptr);
}