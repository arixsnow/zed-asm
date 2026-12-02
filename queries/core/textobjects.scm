; SPDX-License-Identifier: MIT

(label_block
    label: (_)
    .
    (_) @function.inside
    (_)? @function.inside
    .) @function.around

(comment_block) @comment.around

(line_comment) @comment.around
