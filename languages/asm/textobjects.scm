(label_block
    label: (_)
    .
    (_) @function.inside
    (_)? @function.inside
    .) @function.around

(comment_block) @comment.around

(line_comment) @comment.around

(macro_definition
    body: (_
        .
        (_) @class.inside
        (_)? @class.inside
        .)) @class.around

(block_comment) @comment.around

(ignored_text) @comment.around

(preproc_comment) @comment.around
