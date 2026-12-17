// SPDX-License-Identifier: MIT

#include <stdbool.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#include <tree_sitter/api.h>

#include "../../tree-sitter/common/scanner.h"

#define LANGUAGE   ASM_CONCAT(tree_sitter_, ASM_GRAMMAR_NAME)
#define VALID_LINE "mov a, 1"

enum {
    VALID_LENGTH = sizeof(VALID_LINE) - 1,
    FOLLOWING = 4,
    FIRST_TYPED = ' ',
    LAST_TYPED = '~',
    NOTHING_TYPED = FIRST_TYPED - 1,
    CHECKS_PER_BYTE = 1,
};

static const char DETECT_ERROR[] = "detect_error lookahead:";
static const char PROCESS[] = "process version:";
static const char LINE_END_TOKEN[] = "_newline";

const TSLanguage *LANGUAGE(void);

struct Text {
    char *bytes;
    uint32_t length;
};

struct Check {
    TSParser *parser;
    struct Text text;
    bool *comment;
    size_t line_length;
};

struct Budget {
    uint32_t steps;
    uint32_t limit;
};

struct Reading {
    bool read[FOLLOWING + 1];
    bool call_spans;
    bool comment_ends_input;
};

struct ErrorLog {
    uint32_t row;
    bool found;
    uint32_t error_row;
    bool at_line_end;
};

enum Outcome {
    LINES_READ,
    LINES_TAKEN,
    PARSE_RUNS_AWAY,
};

static const char *read_text(void *payload, uint32_t byte, TSPoint position __attribute__((unused)),
    uint32_t *bytes_read)
{
    const struct Text *text = payload;

    if (byte >= text->length) {
        *bytes_read = 0;
        return "";
    }
    *bytes_read = text->length - byte;
    return text->bytes + byte;
}

static bool runs_away(TSParseState *state)
{
    struct Budget *budget = state->payload;

    budget->steps++;
    return budget->steps > budget->limit;
}

static void log_parse(void *payload, TSLogType type __attribute__((unused)), const char *message)
{
    struct ErrorLog *log = payload;
    const char *row = strstr(message, ", row:");

    if (log->found) {
        return;
    }
    if (strncmp(message, PROCESS, sizeof(PROCESS) - 1) == 0 && row != NULL) {
        log->row = (uint32_t)strtoul(row + sizeof(", row:") - 1, NULL, 10);
    } else if (strncmp(message, DETECT_ERROR, sizeof(DETECT_ERROR) - 1) == 0) {
        log->found = true;
        log->error_row = log->row;
        log->at_line_end = strcmp(message + sizeof(DETECT_ERROR) - 1, LINE_END_TOKEN) == 0;
    }
}

static void mark_comment(struct Check *check, TSNode node)
{
    uint32_t byte = ts_node_start_byte(node);
    uint32_t end = ts_node_end_byte(node);

    while (byte < end && byte < check->line_length) {
        check->comment[byte] = true;
        byte++;
    }
}

static bool comment_ends_input(const struct Check *check, TSNode node)
{
    const char *type = ts_node_type(node);

    return ts_node_start_point(node).row == 0
        && ts_node_end_byte(node) == check->text.length
        && (strcmp(type, "block_comment") == 0 || strcmp(type, "preproc_comment") == 0);
}

static void read_ignored(struct Reading *reading, uint32_t first, uint32_t last)
{
    uint32_t row = first > 0 ? first : 1;

    while (row <= last && row <= FOLLOWING) {
        reading->read[row] = true;
        row++;
    }
}

static void read_tree(struct Check *check, TSTreeCursor *cursor, bool inside_error,
    struct Reading *reading)
{
    TSNode node = ts_tree_cursor_current_node(cursor);
    bool error = inside_error || ts_node_is_error(node);
    TSPoint start = ts_node_start_point(node);
    TSPoint end = ts_node_end_point(node);
    const char *type = ts_node_type(node);

    if (comment_ends_input(check, node)) {
        reading->comment_ends_input = true;
    }
    if (ts_node_is_extra(node)) {
        mark_comment(check, node);
        return;
    }
    if (start.row == 0 && end.row > 0 && strcmp(type, "macro_call") == 0) {
        reading->call_spans = true;
    }
    if (!error && strcmp(type, "ignored_text") == 0) {
        read_ignored(reading, start.row, end.row);
    }
    if (!error
        && !ts_node_has_error(node)
        && start.row > 0
        && start.row <= FOLLOWING
        && start.column == 0
        && end.row == start.row
        && end.column == VALID_LENGTH
        && strcmp(type, "instruction") == 0) {
        reading->read[start.row] = true;
    }
    if (ts_tree_cursor_goto_first_child(cursor)) {
        do {
            read_tree(check, cursor, error, reading);
        } while (ts_tree_cursor_goto_next_sibling(cursor));
        ts_tree_cursor_goto_parent(cursor);
    }
}

static bool joins(const struct Check *check)
{
    size_t length = check->line_length;

    while (length > 0 && is_blank(check->text.bytes[length - 1])) {
        length--;
    }
    return length > 0 && check->text.bytes[length - 1] == '\\';
}

static bool call_goes_on(const struct Check *check, const struct Reading *reading)
{
    size_t length = check->line_length;

    while (length > 0 && (is_blank(check->text.bytes[length - 1]) || check->comment[length - 1])) {
        length--;
    }
    return ASM_GNU_SYNTAX
        && reading->call_spans
        && length > 0
        && strchr(",;+-*/%&|^<>=!", check->text.bytes[length - 1]) != NULL;
}

static void compose(struct Check *check, const char *line, size_t length, int typed)
{
    size_t used = length;
    uint32_t index = 0;

    memcpy(check->text.bytes, line, length);
    if (typed != NOTHING_TYPED) {
        check->text.bytes[used] = (char)typed;
        used++;
    }
    check->line_length = used;
    check->text.bytes[used] = '\n';
    used++;
    while (index < FOLLOWING) {
        memcpy(check->text.bytes + used, VALID_LINE "\n", VALID_LENGTH + 1);
        used += VALID_LENGTH + 1;
        index++;
    }
    check->text.length = (uint32_t)used;
}

static TSTree *parse_text(struct Check *check)
{
    struct Budget budget = {.steps = 0, .limit = check->text.length * CHECKS_PER_BYTE};
    TSInput input = {.payload = &check->text, .read = read_text, .encoding = TSInputEncodingUTF8};
    TSParseOptions options = {.payload = &budget, .progress_callback = runs_away};
    TSTree *tree = ts_parser_parse_with_options(check->parser, NULL, input, options);

    if (tree == NULL) {
        ts_parser_reset(check->parser);
    }
    return tree;
}

static bool error_before_line_end(struct Check *check, uint32_t last_row)
{
    struct ErrorLog log = {.row = 0, .found = false, .error_row = 0, .at_line_end = false};
    TSLogger logger = {.payload = &log, .log = log_parse};
    TSTree *tree = NULL;

    ts_parser_set_logger(check->parser, logger);
    tree = parse_text(check);
    ts_parser_set_logger(check->parser, (TSLogger){.payload = NULL, .log = NULL});
    ts_tree_delete(tree);
    return log.found && log.error_row <= last_row && !log.at_line_end;
}

static enum Outcome parse(struct Check *check)
{
    struct Reading reading = {.read = {false}, .call_spans = false, .comment_ends_input = false};
    TSTree *tree = parse_text(check);
    TSTreeCursor cursor;
    uint32_t last_row = 0;
    uint32_t row = 0;

    if (tree == NULL) {
        return PARSE_RUNS_AWAY;
    }
    memset(check->comment, 0, sizeof(*check->comment) * check->line_length);
    cursor = ts_tree_cursor_new(ts_tree_root_node(tree));
    read_tree(check, &cursor, false, &reading);
    ts_tree_cursor_delete(&cursor);
    ts_tree_delete(tree);
    if (reading.comment_ends_input) {
        return LINES_READ;
    }
    last_row = joins(check) ? 1U : 0U;
    row = last_row + 2;
    while (row <= FOLLOWING) {
        if (!reading.read[row]) {
            return LINES_TAKEN;
        }
        row++;
    }
    if (reading.read[last_row + 1]
        || (last_row == 0 && call_goes_on(check, &reading))
        || error_before_line_end(check, last_row)) {
        return LINES_READ;
    }
    return LINES_TAKEN;
}

static char *read_file(const char *path, size_t *size)
{
    FILE *file = fopen(path, "rb");
    char *bytes = NULL;
    long length = -1;

    if (file == NULL) {
        return NULL;
    }
    if (fseek(file, 0, SEEK_END) == 0) {
        length = ftell(file);
    }
    if (length >= 0 && fseek(file, 0, SEEK_SET) == 0) {
        bytes = malloc((size_t)length + 1);
    }
    if (bytes != NULL && fread(bytes, 1, (size_t)length, file) != (size_t)length) {
        free(bytes);
        bytes = NULL;
    }
    fclose(file);
    *size = (size_t)length;
    return bytes;
}

static size_t longest_line(const char *lines, size_t size)
{
    size_t longest = 0;
    size_t start = 0;
    size_t index = 0;

    while (index <= size) {
        if (index == size || lines[index] == '\n') {
            if (index - start > longest) {
                longest = index - start;
            }
            start = index + 1;
        }
        index++;
    }
    return longest;
}

static int check_lines(struct Check *check, const char *lines, size_t size)
{
    unsigned long checked = 0;
    unsigned long failed = 0;
    size_t start = 0;
    size_t end = 0;
    int typed = NOTHING_TYPED;
    enum Outcome outcome = LINES_READ;

    while (start < size) {
        end = start;
        while (end < size && lines[end] != '\n') {
            end++;
        }
        for (typed = NOTHING_TYPED; typed <= LAST_TYPED; typed++) {
            compose(check, lines + start, end - start, typed);
            outcome = parse(check);
            checked++;
            if (outcome != LINES_READ) {
                failed++;
                printf("%s: \"%.*s\"\n",
                    outcome == PARSE_RUNS_AWAY ? "the parse runs away" : "takes the lines after it",
                    (int)check->line_length, check->text.bytes);
            }
        }
        start = end + 1;
    }
    if (failed > 0) {
        printf("%lu of %lu unfinished lines fail\n", failed, checked);
        return EXIT_FAILURE;
    }
    return EXIT_SUCCESS;
}

int main(int argc, char **argv)
{
    struct Check check = {.parser = NULL, .text = {NULL, 0}, .comment = NULL, .line_length = 0};
    size_t size = 0;
    size_t longest = 0;
    char *lines = NULL;
    int status = EXIT_FAILURE;

    if (argc != 2) {
        fputs("usage: lines PREFIXES\n", stderr);
        return EXIT_FAILURE;
    }
    lines = read_file(argv[1], &size);
    if (lines == NULL) {
        fprintf(stderr, "cannot read %s\n", argv[1]);
        return EXIT_FAILURE;
    }
    longest = longest_line(lines, size);
    check.text.bytes = malloc(longest + 2 + FOLLOWING * (VALID_LENGTH + 1));
    check.comment = malloc(sizeof(*check.comment) * (longest + 1));
    check.parser = ts_parser_new();
    if (check.text.bytes == NULL || check.comment == NULL) {
        fputs("out of memory\n", stderr);
    } else if (!ts_parser_set_language(check.parser, LANGUAGE())) {
        fputs("the runtime cannot load this parser\n", stderr);
    } else {
        status = check_lines(&check, lines, size);
    }
    free(check.comment);
    free(check.text.bytes);
    free(lines);
    ts_parser_delete(check.parser);
    return status;
}
